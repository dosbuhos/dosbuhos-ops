// Programas (Eric, 17 Dec 2026): what Dos Búhos runs each month to bring people in, whether it is working, and the
// experiences that would fill the month (src/catalogo.js), each with what it is for, its goal, its budget and its estimate.
// The page has no frame on the canvas: it is drawn here with the kit's own classes (pulso.css: .pg, .banda, .heroe,
// .marcha, .libro, .tabs, .lista, .hb-panel, and on the phone .m-banda and the rest), so its type and spacing are those
// of Reservas, Ventas and Reseñas. Cards and forms use inline styles in the same values as the kit's cards.
//   pagina(r, o)     the band and the body, from /api/programas (o: tel, dinero, puede, pestana, objetivo, sel, hoy)
//   tarjeta(x, o)    one program, idea or suggested experience: what it is, its goal and numbers, its actions
//   formulario(x, o) the same, to edit (or a new one)
//   lista(r, o)      the rows the page shows for its tab and objective (also used to pick the first one)
const C = { banda: '#444340', papel: '#f1ecdf', tenue: '#c9c4b7', raya_b: '#5f5d56', fondo: '#f6f4ee', hoja: '#fdfcf9', tinta: '#1c1a18', tinta2: '#4a463f', mut: '#69635a',
  raya: '#dcd6c8', raya2: '#e4e0d5', acento: '#0a6f7c', acentoF: '#ddeeef', rojo: '#a3301e', rojoF: '#f7e4df', ambar: '#855600', ambarF: '#f6ead0', verde: '#2a6a3c', verdeF: '#e2eddf' };
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DIAS_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], DIAS_P = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const nombreMes = (m) => MESES[Number(m.slice(5)) - 1];
const fc = (f) => (f ? `${Number(f.slice(8))} ${MES_C[Number(f.slice(5, 7)) - 1]}` : '');
const fl = (f) => (f ? `${DIAS[new Date(`${f}T12:00:00Z`).getUTCDay()]} ${Number(f.slice(8))} de ${MESES[Number(f.slice(5, 7)) - 1]}` : '');
const dias = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
const pesos = (n) => `$${Math.round(n).toLocaleString('es-MX')}`;
const miles = (n) => (Math.abs(n) >= 10000 ? `$${Math.round(n / 1000).toLocaleString('es-MX')} mil` : pesos(n));
const num = (n) => Math.round(n).toLocaleString('es-MX');
const y = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const svg = (d, s = 20, w = 1.8) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  izq: (s) => svg('<path d="m15 6-6 6 6 6"/>', s), der: (s) => svg('<path d="m9 6 6 6-6 6"/>', s), mas: (s = 18) => svg('<path d="M12 5v14M5 12h14"/>', s, 2),
  chispa: (s = 18) => svg('<path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/><circle cx="12" cy="12" r="2.5"/>', s),
  hoja: (s = 18) => svg('<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>', s),
  copiar: (s = 16) => svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>', s),
  alerta: (s = 18) => svg('<path d="M12 9v4M12 17h.01"/><path d="M10.3 4.2 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/>', s),
  cerrar: (s = 22) => svg('<path d="M6 6l12 12M18 6 6 18"/>', s, 2), cal: (s = 18) => svg('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', s),
};
export const MEGAFONO = (s = 22) => svg('<path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M8 15l1.2 4.2"/>', s, 1.7);
export const OBJ = { 'llenar-mes': 'Llenar el mes', 'temporada-baja': 'Temporada baja', 'dias-flojos': 'Días flojos', marca: 'Presencia de marca', 'vender-vino': 'Vender vino', comunidad: 'Comunidad' };

// ---- what each item is, in words ----
/** The state of an item: [label, colour, background]. A suggestion and an idea are quiet; what runs is the accent; what
 *  is short of its goal at this point of its window is amber; a program with nothing to count it by, amber too. */
export function situacion(x, hoy) {
  if (x.clave) { if (!x.f) return !x.lanzar ? ['Idea', C.mut, '#ebe7dd'] : hoy >= x.lanzar ? ['Empezar ya', C.ambar, C.ambarF] : [`Empezar el ${fc(x.lanzar)}`, C.acento, C.acentoF];
    const d = dias(hoy, x.f), aviso = x.lanzar || new Date(Date.parse(`${x.f}T12:00:00Z`) - 21 * 86_400_000).toISOString().slice(0, 10);
    // already started: it runs until its last day, then it is over (Eric, 20 Dec 2026: "Faltan -2 días" on one running)
    if (d < 0) { const q = x.fin ? dias(hoy, x.fin) : -1;
      return q > 0 ? [`En curso, quedan ${q} ${q === 1 ? 'día' : 'días'}`, C.acento, C.acentoF] : q === 0 ? ['En curso, último día', C.acento, C.acentoF] : ['Ya pasó', C.mut, '#ebe7dd']; }
    if (d === 0) return ['Es hoy', C.ambar, C.ambarF];
    return d < 14 ? [`Faltan ${d} ${d === 1 ? 'día' : 'días'}`, C.ambar, C.ambarF] : hoy >= aviso ? ['Empezar ya', C.ambar, C.ambarF] : [`Empezar el ${fc(aviso)}`, C.acento, C.acentoF]; }
  if (x.estado === 'idea') return ['Idea', C.mut, '#ebe7dd'];
  const dsc = x.numeros && x.numeros.descuento;
  if (x.soloEfectivo && dsc && dsc.conTarjeta > 0 && x.estado === 'activo') return [`${dsc.conTarjeta} con tarjeta`, C.rojo, C.rojoF];
  if (x.estado === 'pausado') return ['Pausado', C.ambar, C.ambarF];
  if (x.estado === 'terminado') return ['Terminó', C.mut, '#ebe7dd'];
  if (x.empieza) return [`Empieza en ${dias(hoy, x.desde)} ${dias(hoy, x.desde) === 1 ? 'día' : 'días'}`, C.acento, C.acentoF];
  const r = ritmo(x, hoy);
  if (r && r.atras) return ['Va atrás', C.ambar, C.ambarF];
  return ['Corriendo', C.verde, C.verdeF];
}
/** Where a program stands against its goal: its share done, and the share of its window gone. */
export function ritmo(x, hoy) {
  if (!x.metaPersonas || x.logrado == null || !x.numeros || !x.numeros.desde) return null;
  const tot = x.tipo === 'continuo' ? null : dias(x.desde, x.hasta || x.desde) + 1;
  const ini = x.tipo === 'continuo' ? x.numeros.desde : x.desde, fin = x.tipo === 'continuo' ? finDeMes(x.numeros.desde.slice(0, 7)) : x.hasta;
  const largo = tot || dias(ini, fin) + 1, ido = Math.min(largo, Math.max(0, dias(ini, x.numeros.hasta) + 1));
  const hecho = x.logrado / x.metaPersonas, tiempo = ido / largo;
  return { hecho, tiempo, atras: tiempo > 0.25 && hecho < tiempo - 0.15, falta: Math.max(0, x.metaPersonas - x.logrado), quedan: largo - ido };
}
const finDeMes = (m) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).toISOString().slice(0, 10);
/** Its weekdays in short ("Jue y vie"), or null when it runs on one or none. */
const variosDias = (x) => ((x.dias || []).length > 1 ? mayus(y(x.dias.map((d) => DIAS_C[d]))) : null);
const horario = (x) => (x.horaDesde ? `de ${x.horaDesde}${x.horaHasta ? ` a ${x.horaHasta}` : ''}` : '');
const cuandoCorto = (x) => {
  if (x.clave) return x.f ? [fc(x.f), x.fin ? `al ${fc(x.fin)}` : DIAS[new Date(`${x.f}T12:00:00Z`).getUTCDay()]] : variosDias(x) ? [variosDias(x), horario(x) || 'en el mes'] : x.diaSemana != null ? [mayus(DIAS[x.diaSemana]), horario(x) || 'en el mes'] : ['Todo el mes', horario(x)];
  if ((x.fechas || []).length) { const p = x.proxima; return p ? [p.fecha ? mayus(`${DIAS_C[new Date(`${p.fecha}T12:00:00Z`).getUTCDay()]} ${fc(p.fecha)}`) : mayus(nombreMes(p.mes)), 'el próximo'] : ['Sin fechas', 'por delante']; }
  if (x.tipo === 'continuo') return variosDias(x) ? [variosDias(x), horario(x) || 'cada semana'] : x.diaSemana != null ? [mayus(DIAS[x.diaSemana]), horario(x) || 'cada semana'] : [x.cuando || 'Cada semana', x.desde ? `desde el ${fc(x.desde)}` : ''];
  return [fc(x.desde), x.hasta ? `al ${fc(x.hasta)}` : ''];
};
const fechas = (x) => (x.clave ? (x.formato || '') : (x.fechas || []).length ? `${x.cuando || 'En fechas propias'}${x.proxima ? `. Sigue: ${x.proxima.que}, ${cuandoSesion(x.proxima).replace(/^./, (c) => c.toLowerCase())}` : ''}` : x.tipo === 'continuo' ? `${x.cuando || 'Cada semana'}, desde el ${fc(x.desde)}${x.hasta ? ` hasta el ${fc(x.hasta)}` : ''}` : `Del ${fc(x.desde)} al ${fc(x.hasta)}${x.cuando && !/^\d/.test(x.cuando) ? `, ${x.cuando}` : ''}`);

/** A change against last year as words and a colour. */
function contra(ahora, antes) {
  if (antes == null) return ['Sin dato del año pasado para comparar.', C.mut];
  if (!antes) return [ahora ? 'El año pasado no hubo en esas fechas.' : 'Tampoco hubo el año pasado.', C.mut];
  const p = Math.round(((ahora - antes) / antes) * 100);
  return [`${p > 0 ? '+' : ''}${p}% contra el año pasado (${num(antes)})`, p >= 5 ? C.verde : p <= -5 ? C.rojo : C.mut];
}
/** The program's measured number: [big, what it is, comparison, colour]. */
export function numero(x, dinero) {
  const m = x.numeros || {};
  if (x.clave || x.estado === 'idea') return null;
  if (x.empieza) return [fc(x.desde), 'empieza', 'Se mide desde que empiece.', C.mut];
  if (m.descuento) { const d = m.descuento;
    if (!dinero) return [num(d.cuentas), `cuentas con ${d.pct}% de descuento, ${m.ventana}`, '', C.mut];
    const dif = d.promedioResto ? Math.round(((d.promedio - d.promedioResto) / d.promedioResto) * 100) : 0;
    return [miles(d.regalado), `en descuentos, ${d.cuentas} ${d.cuentas === 1 ? 'cuenta' : 'cuentas'} (${m.ventana})`,
      d.cuentas ? `Su cuenta promedio, ${pesos(d.promedio)}: ${dif >= 0 ? `${dif}% más` : `${-dif}% menos`} que una sin descuento (${pesos(d.promedioResto)}).` : 'Nadie lo usó en estas fechas.', d.cuentas && dif < 0 ? C.rojo : C.mut]; }
  if (m.vendido) { const v = m.vendido, [t, col] = contra(v.u, v.antes && v.antes.u);
    const gasto = m.compras && m.compras.total != null ? m.compras.total : v.neto;   // everything its guests bought, wine included
    return [num(v.u), `vendidos en Parrot, ${m.ventana}${dinero && gasto ? ` (${miles(gasto)} en sus cuentas)` : ''}`, t, col]; }
  if (m.personas) { const p = m.personas, [t, col] = contra(p.n, p.antes && p.antes.n);
    return [num(p.n), `personas con reservación los ${p.dia}, ${m.ventana}`, t, col]; }
  return null;
}

// ---- which items the page lists ----
// Programados first, and the page opens on it (Eric, 18 Dec 2026: the list is the key to the letters on the calendar)
export const PESTANAS = [['programados', 'Programados'], ['ideas', 'Ideas'], ['todos', 'Todos'], ['semana', 'Esta semana']];
/** The rows of the month for a tab and an objective, in groups: [group, note, items]. */
export function grupos(r, { pestana = 'programados', objetivo = '', hoy, filtro = null, anio = null }) {
  const ok = (x) => (!objetivo || (x.objetivos || []).includes(objetivo)) && pasa(x, filtro || {});
  if (filtro && filtro.anio && anio) return gruposAnio(anio, { pestana, hoy, ok }).map(([t, n, xs, nom]) => [t, n, ordenar(xs, filtro.orden), nom]);
  return gruposMes(r, { pestana, hoy, ok }).map(([t, n, xs, nom]) => [t, n, ordenar(xs, filtro && filtro.orden), nom]);
}
function gruposMes(r, { pestana, hoy, ok }) {
  const ps = r.programas.filter(ok), sug = r.sugerencias.filter(ok);
  const corr = ps.filter((x) => x.estado === 'activo' && !x.empieza), emp = ps.filter((x) => x.estado === 'activo' && x.empieza), pau = ps.filter((x) => x.estado === 'pausado');
  const ter = ps.filter((x) => x.estado === 'terminado'), ideasEq = ps.filter((x) => x.estado === 'idea');
  const fechasS = sug.filter((x) => x.f), mejor = sug.filter((x) => !x.f).slice(0, 6), mas = sug.filter((x) => !x.f).slice(6);
  const pasado = r.mes < hoy.slice(0, 7), mes = nombreMes(r.mes);
  const g = [];
  if (pestana !== 'ideas') {
    g.push(['Corriendo', corr.length ? '' : pasado ? '' : 'Nada corre todavía este mes.', corr]);
    if (emp.length) g.push(['Por empezar', '', emp]);
    if (pau.length) g.push(['Pausados', '', pau]);
  }
  if (pestana !== 'programados') {
    if (fechasS.length) g.push([`Fechas de ${mes}${fechasS.some((x) => x.prepara) ? ' y las que ya hay que preparar' : ''}`, 'Cada una empieza cuando lo pide su plan.', [...fechasS].sort((a, b) => a.f.localeCompare(b.f)), ['fecha', 'fechas']]);
    if (ideasEq.length) g.push(['Ideas del equipo y de Claude', '', ideasEq, ['idea', 'ideas']]);
    if (mejor.length) g.push([`Experiencias para ${mes}`, nota(r.contexto), mejor, ['experiencia', 'experiencias']]);
    if (mas.length) g.push(['Más experiencias que caben en el mes', '', mas, ['experiencia', 'experiencias']]);
  }
  if (pestana === 'todos' && ter.length) g.push(['Terminados', '', ter]);
  return g.filter(([, n, xs]) => xs.length || n).map(([t, n, xs, nom]) => [t, n, xs, nom || ['programa', 'programas']]);
}
const nota = (c) => (!c ? '' : c.temporada === 'baja' && c.flojos.length ? `Primero las que llenan la temporada baja y los ${y(c.flojos.map((d) => DIAS[d]))}.`
  : c.flojos.length ? `Primero las que llenan los ${y(c.flojos.map((d) => DIAS[d]))}.` : '');
// ---- the kitchen's capacity: how it was estimated, and Claude to look again (V10) ----
/** c: /api/programas's capacidad. estado: '' | 'revisando' | an error. */
export function capacidadH(c, o, estado = '') {
  if (!c) return '';
  const f = c.creada ? new Date(c.creada) : null, fecha = f ? `${f.getUTCDate()} ${MES_C[f.getUTCMonth()]} ${f.getUTCFullYear()}` : '';
  const cifra = (v, t) => `<div style="flex: ${o.tel ? '1 1 100%' : '1 1 130px'}; padding: 10px 12px; border-radius: 10px; background: ${C.hoja}; border: 1px solid ${C.raya};"><div class="cif tab" style="font-size: 26px; font-weight: 700; line-height: 1.1;">${v}</div><div style="font-size: 13px; color: ${C.mut}; line-height: 1.35;">${t}</div></div>`;
  const d = c.datos, dias = d && d.diasMasGente ? d.diasMasGente.filter((x) => x.personas).slice(0, 3) : [];
  return `<div style="display: flex; flex-direction: column; gap: 16px; color: ${C.tinta};">
    <div><h2 class="bodoni" style="margin: 0; font-size: 26px; font-weight: 500; line-height: 1.15;">Lo que puede atender la cocina</h2><p style="margin: 4px 0 0; font-size: 14px; color: ${C.mut};">Un estimado${fecha ? ` del ${fecha}` : ''}${c.por ? `, ${esc(c.por)}` : ''}. ${esc(c.supuestos || '')}</p></div>
    <div style="display: flex; flex-wrap: wrap; gap: 8px;">${cifra(num(c.personasDia), 'personas al día')}${c.personasHora ? cifra(num(c.personasHora), 'en la hora más fuerte') : ''}${c.platosHora ? cifra(num(c.platosHora), 'platillos por hora') : ''}</div>
    ${c.cambio ? `<p style="margin: 0; padding: 10px 12px; border-radius: 10px; background: ${C.acentoF}; font-size: 14px; line-height: 1.45;">${esc(c.cambio)}</p>` : ''}
    <div><div style="font-size: 14px; font-weight: 700; margin-bottom: 6px;">Cómo se calculó</div><ol style="margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: 14.5px; line-height: 1.5;">${(c.metodo || []).map((p) => `<li>${esc(p)}</li>`).join('')}</ol></div>
    ${d ? `<div style="font-size: 13.5px; line-height: 1.5; color: ${C.tinta2};"><b style="font-weight: 650;">Datos de ${esc(d.desde)} a ${esc(d.hasta)}:</b> ${d.platosPersona != null ? `${d.platosPersona} platillos por persona (${d.diasConConteo} días con conteo)` : ''}${d.partePico != null ? `; ${Math.round(d.partePico * 100)}% del día llega en la hora más fuerte (${d.diasFuertes} días con 40 o más reservados${d.horaPicoComun ? `, casi siempre a las ${d.horaPicoComun}` : ''})` : ''}${dias.length ? `; días con más gente: ${esc(dias.map((x) => `${fc(x.fecha)}, ${x.personas} personas y ${x.platos} platillos`).join('; '))}` : ''}.</div>` : ''}
    <p style="margin: 0; font-size: 13px; color: ${C.mut}; line-height: 1.45;">Para afinarlo: la hora en que cada platillo entra a cocina (hoy se cuenta a la hora en que se abrió la cuenta) y los días con quejas de lentitud en las reseñas.</p>
    ${o.puede ? `<div style="display: flex; flex-direction: column; gap: 6px;"><button type="button" data-revisar-capacidad${estado === 'revisando' ? ' disabled' : ''} style="${btn(true)}">${IC.chispa(17)}${estado === 'revisando' ? 'Claude está revisando los datos…' : 'Revisar con Claude con los datos de hoy'}</button>${estado && estado !== 'revisando' ? `<p role="status" style="margin: 0; color: ${C.rojo}; font-weight: 600;">${esc(estado)}</p>` : ''}<span style="font-size: 12.5px; color: ${C.mut};">Lee las últimas diez semanas de Parrot y OpenTable y guarda un estimado nuevo solo si los datos lo sostienen.</span></div>` : ''}
  </div>`;
}

// ---- filtering and sorting the list (V10, Eric 18 Dec 2026: "work on the filtering for that section... special
// occasions like Valentine's Day, Mother's Day... sort the programs by month"; "your sorting design kind of falls flat") ----
export const RECURSOS = { sommelier: 'Sommelier (Ángel)', cocina: 'Cocina y menú', equipo: 'Equipo y capacitación', diseno: 'Diseño de la experiencia', espacio: 'Un espacio de la bodega', descuento: 'Descuento o regalo', aliados: 'Aliados', otro: 'Otro' };
export const ESFUERZO = { facil: 'Fácil', medio: 'Medio', trabajo: 'Pide trabajo' };
const pascua = (a) => { const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3), i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451), mes = Math.floor((i + m - 7 * n + 114) / 31), dia = ((i + m - 7 * n + 114) % 31) + 1; return `${a}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`; };
const tercerDomingo = (a, m) => { let f = `${a}-${m}-01`; while (dow(f) !== 0) f = masD(f, 1); return masD(f, 14); };
/** The year's special dates: what a program is for, by its name or its days. rango(a) gives the dates in year a. */
export const FECHAS_ESP = [
  { k: 'reyes', t: 'Reyes (6 ene)', re: /\breyes\b|rosca/i, rango: (a) => [`${a}-01-06`, `${a}-01-06`] },
  { k: 'valentin', t: 'San Valentín (14 feb)', re: /valent[ií]n|amor y amistad|enamorad/i, rango: (a) => [`${a}-02-13`, `${a}-02-15`] },
  { k: 'santa', t: 'Semana Santa', re: /semana santa|pascua/i, rango: (a) => [masD(pascua(a), -7), pascua(a)] },
  { k: 'madres', t: 'Día de las Madres (10 may)', re: /d[ií]a de las madres|mam[áa]s?\b/i, rango: (a) => [`${a}-05-10`, `${a}-05-10`] },
  { k: 'padre', t: 'Día del Padre', re: /d[ií]a del padre|pap[áa]s?\b/i, rango: (a) => { const f = tercerDomingo(a, '06'); return [masD(f, -1), f]; } },
  { k: 'vendimia', t: 'Vendimia', re: /vendimia|cosecha de la uva|pisa de uva/i, rango: () => null },
  { k: 'sanmiguel', t: 'Fiestas de San Miguel', re: /fiestas de san miguel|alborada|arc[aá]ngel/i, rango: (a) => [`${a}-09-26`, `${a}-09-29`] },
  { k: 'muertos', t: 'Día de Muertos', re: /muertos|catrina|ofrenda/i, rango: (a) => [`${a}-10-31`, `${a}-11-02`] },
  { k: 'navidad', t: 'Navidad', re: /navidad|nochebuena|posada|navideñ/i, rango: (a) => [`${a}-12-20`, `${a}-12-25`] },
  { k: 'anio', t: 'Año Nuevo', re: /a[ñn]o nuevo|fin de a[ñn]o|\bbrindis\b|nochevieja/i, rango: (a) => [`${a}-12-30`, `${a}-12-31`] },
];
/** The special dates an item is for: its name says so, or its own date (one day, or a short run) falls on one. */
export function especiales(x) {
  const txt = `${x.titulo || ''} ${x.gancho || ''}`, d0 = x.f || (x.desde && x.hasta && dias(x.desde, x.hasta) <= 10 ? x.desde : null), d1 = x.fin || x.f || (d0 ? x.hasta : null);
  return FECHAS_ESP.filter((e) => e.re.test(txt) || (d0 && (() => { const r = e.rango(Number(d0.slice(0, 4))); return r && d0 <= r[1] && d1 >= r[0]; })())).map((e) => e.k);
}
/** Experience (it is sold), promotion (it gives something), special date, or a seed (brings bookings later, not that day). */
export function tipoDe(x) {
  if (x.estimado && x.estimado.siembra) return 'siembra';
  if (x.f || especiales(x).length) return 'fecha';
  if (x.descuento || x.regalo) return 'promocion';
  return 'experiencia';
}
export const TIPOS_F = { experiencia: 'Experiencia', promocion: 'Promoción', fecha: 'Fecha especial', siembra: 'Siembra (no trae comensales ese día)' };
export const FILTROS = [['esp', 'Fecha especial'], ['tipo', 'Tipo'], ['rec', 'Qué necesita'], ['esf', 'Esfuerzo'], ['obj', 'Para qué']];
export const opcionesF = (k) => (k === 'esp' ? FECHAS_ESP.map((e) => [e.k, e.t]) : k === 'tipo' ? Object.entries(TIPOS_F) : k === 'rec' ? Object.entries(RECURSOS).filter(([q]) => q !== 'otro') : k === 'esf' ? Object.entries(ESFUERZO) : Object.entries(OBJ));
export const ORDENES = [['', 'Recomendado'], ['trae', 'Lo que puede traer'], ['empieza', 'Lo que empieza primero'], ['esfuerzo', 'Menos esfuerzo'], ['nombre', 'Nombre']];
const valorF = (x, k) => (k === 'esp' ? especiales(x) : k === 'tipo' ? [tipoDe(x)] : k === 'rec' ? (x.recursos || []).map((r) => r.t) : k === 'esf' ? [x.esfuerzo || ''] : x.objetivos || []);
/** Whether an item passes the filters: within a filter any option will do, across filters all must. */
export const pasa = (x, f = {}) => FILTROS.every(([k]) => !(f[k] || []).length || valorF(x, k).some((v) => f[k].includes(v)));
export const nFiltros = (f = {}) => FILTROS.reduce((s, [k]) => s + (f[k] || []).length, 0) + (f.anio ? 1 : 0);
const ORDEN_ESF = { facil: 0, medio: 1, trabajo: 2 };
const trae = (x) => (x.estimado && !x.estimado.siembra ? x.estimado.personas || 0 : x.metaPersonas || 0);
const empieza = (x) => x.lanzar || x.f || x.desde || '9';
export function ordenar(xs, orden) {
  if (!orden) return xs;
  const c = { trae: (a, b) => trae(b) - trae(a), empieza: (a, b) => empieza(a).localeCompare(empieza(b)), esfuerzo: (a, b) => (ORDEN_ESF[a.esfuerzo] ?? 3) - (ORDEN_ESF[b.esfuerzo] ?? 3), nombre: (a, b) => a.titulo.localeCompare(b.titulo, 'es') }[orden];
  return c ? [...xs].sort((a, b) => c(a, b) || a.titulo.localeCompare(b.titulo, 'es')) : xs;
}
/** The month an item of the year's list belongs to: its own (an experience), when its idea or its program starts. */
const mesDe = (x, hoy) => x.mes || (x.estado === 'idea' || x.desde > hoy ? String(x.desde).slice(0, 7) : hoy.slice(0, 7));
/** The year's list (the filter "Todo el año"), month by month from this one. */
function gruposAnio(A, { pestana, hoy, ok }) {
  const xs = [...(pestana !== 'ideas' ? A.programas.filter((x) => ['activo', 'pausado'].includes(x.estado)) : []),
    ...(pestana !== 'programados' ? [...A.programas.filter((x) => x.estado === 'idea'), ...A.sugerencias] : [])].filter(ok);
  return meses12(hoy).map((m) => [`${mayus(nombreMes(m))}${m.slice(0, 4) !== hoy.slice(0, 4) ? ` ${m.slice(0, 4)}` : ''}`, '', xs.filter((x) => mesDe(x, hoy) === m), ['programa o idea', 'programas e ideas']]).filter(([, , ys]) => ys.length);
}

export const elementos = (r, o) => grupos(r, o).flatMap(([, , xs]) => xs);
export const llave = (x) => (x.clave ? `s/${encodeURIComponent(x.clave)}` : `p/${x.id}`);
const cuenta = (r, pestana, o) => elementos(r, { ...o, pestana }).length;

// ---- pieces ----
const chip = ([t, col, fondo], extra = '') => `<span style="display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 9px; border-radius: 12px; font-size: 13px; font-weight: 650; white-space: nowrap; color: ${col}; background: ${fondo}; ${extra}">${esc(t)}</span>`;
const etiquetas = (xs, chico) => (xs || []).map((k) => `<span style="display: inline-flex; align-items: center; height: ${chico ? 22 : 24}px; padding: 0 8px; border-radius: 6px; font-size: ${chico ? 12.5 : 13}px; font-weight: 600; white-space: nowrap; color: ${C.tinta2}; background: #ebe7dd;">${esc(OBJ[k] || k)}</span>`).join('');
/** The tag of an experience built around a partner («Con chef invitado»): teal, so it reads apart from the aims. */
const conTag = (t, chico) => `<span style="display: inline-flex; align-items: center; gap: 5px; height: ${chico ? 22 : 24}px; padding: 0 8px; border-radius: 6px; font-size: ${chico ? 12.5 : 13}px; font-weight: 650; white-space: nowrap; color: ${C.acento}; background: ${C.acentoF};">${esc(t)}</span>`;
const barra = (hecho, col, alto = 6) => `<span style="display: block; height: ${alto}px; border-radius: ${alto / 2}px; background: ${C.raya2}; overflow: hidden;"><span style="display: block; height: 100%; width: ${Math.max(2, Math.min(100, Math.round(hecho * 100)))}%; background: ${col}; border-radius: ${alto / 2}px;"></span></span>`;
/** The goal column of a row: progress against the goal, the goal alone, or the estimate of an idea. */
function metaCorta(x, hoy, dinero) {
  if ((x.clave || x.estado === 'idea') && x.estimado && x.estimado.unidad) return `<div class="cif tab" style="font-size: 15px; font-weight: 650;">${num(x.estimado.personas)} ${esc(x.estimado.unidad)}</div><div class="c-s">estimado</div>`;
  if ((x.clave || x.estado === 'idea') && x.estimado && x.estimado.siembra) return `<div style="font-size: 14.5px; font-weight: 650; line-height: 1.3;">Para los meses que siguen</div><div class="c-s">no trae comensales ese día</div>`;
  if (x.clave || x.estado === 'idea') { const e = x.estimado || {}; return `<div class="cif tab" style="font-size: 19px; line-height: 1.2;">${num(e.personas || x.metaPersonas || 0)}<span style="font-size: 13.5px; font-weight: 500; color: ${C.mut}; font-stretch: 100%; font-variation-settings: 'wdth' 100;"> personas</span></div><div class="c-s">estimado${dinero && e.pesos ? `, ${miles(e.pesos)}` : ''}</div>`; }
  const r = ritmo(x, hoy);
  if (r) return `<div class="cif tab" style="font-size: 19px; line-height: 1.2;">${num(x.logrado)}<span style="font-size: 13.5px; font-weight: 500; color: ${C.mut}; font-stretch: 100%; font-variation-settings: 'wdth' 100;"> de ${num(x.metaPersonas)}</span></div><div style="margin: 5px 0 3px; max-width: 140px;">${barra(r.hecho, r.atras ? C.ambar : C.verde)}</div><div class="c-s">${x.tipo === 'continuo' ? 'meta del mes' : 'meta'}</div>`;
  const n = numero(x, dinero);
  if (x.metaPersonas) return `<div class="cif tab" style="font-size: 19px; line-height: 1.2;">${num(x.metaPersonas)}<span style="font-size: 13.5px; font-weight: 500; color: ${C.mut}; font-stretch: 100%; font-variation-settings: 'wdth' 100;"> de meta</span></div><div class="c-s" style="color: ${x.empieza ? C.mut : C.ambar};">${x.empieza ? `empieza el ${fc(x.desde)}` : 'falta cómo contarlo'}</div>`;
  if (n) return `<div class="cif tab" style="font-size: 19px; line-height: 1.2;">${esc(n[0])}</div><div class="c-s">${esc(n[1])}</div>`;
  return `<div style="font-size: 14.5px; font-weight: 650; color: ${C.ambar};">Sin meta</div><div class="c-s">ni cómo contarlo</div>`;
}

// ---- the band ----
/** Guests per month in an average year, the month in view full and the others faint, with the average month dashed. */
function climaTexto(c, mes) {
  if (!c) return 'Sin el conteo de comensales para saber cómo suele ser este mes.';
  let t = '';
  if (c.temporada && c.este && c.promedio) { const p = Math.round((c.este / c.promedio - 1) * 100);
    t = Math.abs(p) < 3 ? `Temporada media: ${nombreMes(mes)} suele tener tantos comensales como un mes promedio.` : `Temporada ${c.temporada}: ${nombreMes(mes)} suele tener ${Math.abs(p)}% ${p < 0 ? 'menos' : 'más'} comensales que un mes promedio.`; }
  const f = c.flojos.length ? ` Días flojos: ${y(c.flojos.map((d) => DIAS[d]))}.` : '';
  return (t + f).trim() || 'Sin el conteo de comensales para saber cómo suele ser este mes.';
}
// On the dark band: the house's red and amber made light enough to read on it (4.5:1 and more).
const OSC = { rojo: '#f4ab9c', ambar: '#e6b768', pista: 'rgba(241,236,223,.16)', servido: 'rgba(241,236,223,.5)' };
const VERDE_O = '#a7d5ae';
/**
 * What is already booked for this month and the next three, against the same month a year before (Eric, 17 Dec 2026:
 * January and February look empty, and programs have to fill them well before the last two weeks, when people book).
 * Each month: its people (this one: the ones who came plus the ones booked), a bar against that month a year before,
 * the day a program has to be announced by to reach it and what the programs already aim at. Months are links.
 */
function agendaDatos(c, hoy) {
  return ((c && c.agenda) || []).map((a, i) => {
    const ref = a.anioAntes ?? a.promedio, refT = a.anioAntes != null ? `${nombreMes(a.mes)} ${Number(a.mes.slice(0, 4)) - 1}` : `un ${nombreMes(a.mes)} promedio`;
    const vino = i === 0 ? a.servidos || 0 : 0, hecho = vino + a.reservadas, pct = ref ? Math.round((hecho / ref) * 100) : null;
    const d = a.lanzar ? dias(hoy, a.lanzar) : null;
    // its deadline gone with the month still mostly empty is red; a deadline gone, or within the month it takes to
    // prepare and announce a program, amber
    const [estado, col] = i === 0 ? ['En curso', C.tenue] : d < 0 ? (pct == null || pct < 50 ? [`Va tarde: había que anunciar antes del ${fc(a.lanzar)}`, OSC.rojo] : ['Anunciar ya', OSC.ambar])
      : d <= 30 ? [`Anunciar antes del ${fc(a.lanzar)}, en ${d} ${d === 1 ? 'día' : 'días'}`, OSC.ambar] : [`Anunciar antes del ${fc(a.lanzar)}`, C.tenue];
    const progs = a.programas ? `${a.programas} ${a.programas === 1 ? 'programa' : 'programas'}${a.meta ? `, meta de ${num(a.meta)} personas` : ', sin meta'}` : 'Ningún programa todavía';
    return { ...a, i, ref, refT, vino, hecho, pct, estado, col, progs, sinProgramas: !a.programas };
  });
}
/**
 * Proponer con Claude (Eric, 17 Dec 2026: the ideas must not land on their own; a window where you pick which to keep).
 * The team says what it is after (an aim, a line in its own words), asks for three, reads them and keeps the ones it
 * wants as ideas of the month; they are neither programmed nor announced. e: { mes, objetivo, pide, cargando, error,
 * ideas, elegidas: Set, guardando }. The window's controls carry data-pp-*; app.js wires them.
 */
export function ventanaPropuestas(e, r, o) {
  const a = agendaDatos(r.contexto, o.hoy).find((x) => x.mes === e.mes), mes = nombreMes(e.mes), n = e.elegidas.size;
  const ctx = !a ? '' : `${mayus(mes)} lleva ${a.ref ? `${a.pct}% de los comensales de ${a.refT}` : `${num(a.hecho)} personas reservadas`}.${a.lanzar ? (o.hoy > a.lanzar ? ` Había que anunciarlo antes del ${fc(a.lanzar)}: lo que elijas tiene que poder anunciarse ya.` : ` Lo que elijas hay que anunciarlo antes del ${fc(a.lanzar)}.`) : ''}`;
  const chips = Object.keys(OBJ).map((k) => { const on = e.objetivo === k;
    return `<button type="button" data-pp-objetivo="${k}" aria-pressed="${on}" style="display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border-radius: 20px; border: 1px solid ${on ? C.tinta : '#c9c2b2'}; background: ${on ? C.tinta : C.hoja}; color: ${on ? C.hoja : C.tinta}; font: 600 14px Archivo, system-ui, sans-serif; cursor: pointer;">${esc(OBJ[k])}</button>`; }).join('');
  const pedir = `<div style="display: flex; flex-direction: column; gap: 12px;${e.ideas ? ` padding-top: 16px; border-top: 1px solid ${C.raya};` : ''}">
      ${e.ideas ? `<span style="font-size: 15px; font-weight: 700;">¿Otras? Cambia lo que pides y vuelve a pedir</span>` : ''}
      <div style="display: flex; flex-direction: column; gap: 8px;"><span style="font-size: 13px; font-weight: 650; color: ${C.mut};">Para qué (si quieres)</span><div style="display: flex; flex-wrap: wrap; gap: 8px;">${chips}</div></div>
      <label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 650; color: ${C.mut};">Algo en particular (si quieres)<textarea data-pp-pide rows="2" maxlength="300" placeholder="Ej. algo para los miércoles, con música en vivo" style="width: 100%; min-height: 64px; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 9px; background: ${C.hoja}; color: ${C.tinta}; font: 400 15px/1.4 Archivo, system-ui, sans-serif; resize: vertical;">${esc(e.pide || '')}</textarea></label>
      <div><button type="button" data-pp-pedir${e.cargando ? ' disabled' : ''} style="${btn(!e.ideas, 'width: auto;')}">${IC.chispa(18)}${e.cargando ? 'Claude está pensando…' : e.ideas ? 'Pedir otras tres' : 'Pedir tres ideas'}</button></div>
    </div>`;
  const pensando = e.cargando ? `<p role="status" style="margin: 0; padding: 14px 16px; border-radius: 10px; background: ${C.acentoF}; color: ${C.tinta}; font-size: 14.5px;">Claude está pensando tres experiencias para ${mes}. Tarda alrededor de un minuto; puedes dejar esta ventana abierta.</p>` : '';
  const error = e.error ? aviso(C.rojo, C.rojoF, esc(e.error)) : '';
  const tarjetaIdea = (x, i) => { const on = e.elegidas.has(i), est = x.estimado || {};
    return `<label style="display: flex; gap: 14px; padding: 16px; border: 1px solid ${on ? C.acento : C.raya}; box-shadow: ${on ? `inset 0 0 0 1px ${C.acento}` : 'none'}; border-radius: 12px; background: ${C.hoja}; cursor: pointer;">
      <input type="checkbox" data-pp-idea="${i}"${on ? ' checked' : ''} aria-label="Guardar «${esc(x.titulo)}» como idea" style="flex: none; width: 22px; height: 22px; margin: 3px 0 0; accent-color: ${C.acento};">
      <span style="display: flex; flex-direction: column; gap: 7px; min-width: 0;">
        <span style="font-family: 'Bodoni Moda', 'Bodoni 72', Didot, serif; font-weight: 500; font-size: 23px; line-height: 1.15; color: ${C.tinta};">${esc(x.titulo)}</span>
        ${x.gancho ? `<span style="font-family: 'Bodoni Moda', 'Bodoni 72', Didot, serif; font-size: 16.5px; line-height: 1.35; color: ${C.tinta2};">${esc(x.gancho)}</span>` : ''}
        ${x.idea ? `<span style="font-size: 14.5px; line-height: 1.5; color: ${C.tinta};">${esc(x.idea)}</span>` : ''}
        ${x.formato ? `<span style="font-size: 13.5px; color: ${C.mut};">${esc(x.formato)}</span>` : ''}
        ${plan(x, true)}
        <span style="font-size: 14px; color: ${C.tinta2};"><b class="tab" style="color: ${C.tinta};">${num(est.personas || 0)} personas</b> estimadas${x.precio ? `, ${pesos(x.precio)} por persona` : ''}${o.dinero && est.pesos ? `, ${miles(est.pesos)} en el mes` : ''}</span>
        ${x.objetivos && x.objetivos.length ? `<span style="display: flex; flex-wrap: wrap; gap: 6px;">${etiquetas(x.objetivos, true)}</span>` : ''}
      </span>
    </label>`; };
  const ideas = e.ideas ? `<div style="display: flex; flex-direction: column; gap: 10px;"><p style="margin: 0; font-size: 14px; color: ${C.mut};">Marca las que quieras guardar. Quedan en Ideas: no se programan ni se anuncian. Cada una dice con quién hacerla y cómo darla a conocer.</p>${e.ideas.map(tarjetaIdea).join('')}</div>` : '';
  const pie = e.ideas ? `<div style="display: flex; gap: 10px; flex-wrap: wrap; padding: 14px 20px; border-top: 1px solid ${C.raya}; background: ${C.fondo};">
      <button type="button" data-pp-guardar${!n || e.guardando ? ' disabled' : ''} style="${btn(true, `flex: 1 1 200px;${!n ? ' opacity: .45; cursor: default;' : ''}`)}">${e.guardando ? 'Guardando…' : !n ? 'Marca las que quieras guardar' : n === 1 ? 'Guardar 1 como idea' : `Guardar ${n} como ideas`}</button>
      <button type="button" data-pp-cerrar style="${btn(false, 'flex: 0 1 140px;')}">Cerrar</button></div>` : '';
  const caja = o.tel ? 'position: fixed; inset: 0; border-radius: 0;' : 'position: relative; width: min(760px, 94vw); max-height: 88vh; border-radius: 14px; box-shadow: 0 24px 60px rgba(28,26,24,.28);';
  return `<div data-pp-velo style="position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: rgba(28,26,24,.45);">
  <div role="dialog" aria-modal="true" aria-labelledby="pp-t" style="${caja} display: flex; flex-direction: column; overflow: hidden; background: ${C.fondo}; color: ${C.tinta}; font-family: Archivo, system-ui, sans-serif;">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 12px 12px 20px; border-bottom: 1px solid ${C.raya};">
      <h2 id="pp-t" tabindex="-1" style="margin: 0; font-family: 'Bodoni Moda', 'Bodoni 72', Didot, serif; font-weight: 500; font-size: ${o.tel ? 24 : 28}px; line-height: 1.1;">Ideas de Claude para ${mes}</h2>
      <button type="button" data-pp-cerrar aria-label="Cerrar" style="display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: 0; border-radius: 10px; background: transparent; color: ${C.tinta}; cursor: pointer;">${IC.cerrar(22)}</button>
    </div>
    <div data-pp-cuerpo style="flex: 1 1 auto; overflow: auto; padding: 16px 20px 20px; display: flex; flex-direction: column; gap: 16px;">
      ${ctx ? `<p style="margin: 0; font-size: 14.5px; color: ${C.tinta2};">${esc(ctx)}</p>` : ''}
      ${e.ideas ? `${pensando}${error}${ideas}${pedir}` : `${pedir}${pensando}${error}`}
    </div>
    ${pie}
  </div>
</div>`;
}

/** The band's numbers: [big, its line, the line under it] and the rows under it. */
// ---- the band of a month (Eric, 18 Dec 2026, V9): a line on the month, four figures and the month day by day ----
// The month tabs say nothing but the month; what a month needs (late, the day to announce it by, its season) goes in
// the line under its title. The calendar shows one number a day, the people that day, against a usual day, and the
// programs that run on it: their names on a computer, two letters on the phone (the same letters the list puts before
// each program, so the list is the key). The days behind with no program on them are named under it.
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'con', 'en', 'por', 'a', 'al', 'para', 'un', 'una', 'que']);
const sinAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Two letters for each program of the month, from its name (Catas Contrapunto: CC, Cata madrugadora: CM), unique. */
export function siglas(r) {
  const out = new Map(), usadas = new Set();
  for (const x of [...r.programas].filter((p) => p.id && p.estado !== 'idea').sort((a, b) => a.id - b.id)) {
    const w = sinAcento(String(x.titulo || '')).split(/[^A-Za-z0-9ñÑ]+/).filter((p) => p && !VACIAS.has(p.toLowerCase())), a = w[0] || 'X';
    const cand = [w[1] ? a[0] + w[1][0] : a.slice(0, 2), a.slice(0, 2), w[2] ? a[0] + w[2][0] : '', w[1] && w[1][1] ? a[0] + w[1][1] : '', ...'23456789'.split('').map((d) => a[0] + d)];
    const c = cand.filter((s) => s.length === 2).map((s) => s.toUpperCase()).find((s) => !usadas.has(s)) || '··';
    usadas.add(c); out.set(x.id, c);
  }
  return out;
}
const masD = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const dow = (f) => new Date(`${f}T12:00:00Z`).getUTCDay();
/** The programs on a date: the active ones tied to some weekdays (or to that one date) whose dates hold it. Those that
 *  run every day (a card, a club) are in the list, not on every day of the calendar. */
const corrEn = (r, f) => r.programas.filter((x) => x.estado === 'activo' && ((x.fechas || []).length ? x.fechas.some((s) => s.fecha === f) : x.desde <= f && (!x.hasta || x.hasta >= f)
  && (x.desde === x.hasta || ((x.dias || []).length > 0 && x.dias.length < 7 && x.dias.includes(dow(f))))));
/** The line under the month's title: whether it is late or when to announce it, then its season and slow days. */
function notaMes(r, o) {
  const a = agendaDatos(r.contexto, o.hoy).find((x) => x.mes === r.mes);
  const aviso = a && a.i > 0 ? `<b style="font-weight: 650; color: ${a.col === C.tenue ? C.papel : a.col};">${esc(a.estado)}.</b> ` : '';
  return `${aviso}${esc(climaTexto(r.contexto, r.mes))}`;
}
/** How a day gone without Parrot's guest count is estimated (the days before 4 Nov 2026). */
const ESTIMADO_T = 'Estimado: las cuentas de restaurante de cada día por las personas por cuenta que Parrot cuenta ese día de la semana desde el 4 de noviembre; antes guardaba 1 persona por cuenta.';
/** Why days gone have no guest count: Parrot's checks before 4 Nov 2026 carry 1 person each; Wansoft's empty days none. */
/** How the tours and tastings of a day before Parrot (10 Aug 2026) are estimated. */
const ESTIMADO_TR = 'Antes del 10 de agosto: del 1 de enero de 2024 al 2 de mayo de 2026, lo que Wansoft cobró cada día más los prepagos de Rezdy que no se cobraron; antes y después, los de Rezdy más los que llegaron sin reserva según lo que Wansoft vendió en el año.';
const sinConteoT = (ds) => (ds.some((d) => d.cuentas != null) ? 'Parrot no guardó cuántas personas había en cada cuenta antes del 4 de noviembre.' : 'Wansoft no registró cuántas personas vinieron.');
/** The four figures of the month: guests, the programs' places, their sales (for those who see money), the programs. */
export function cifras(r, o) {
  const { hoy, dinero } = o, m0 = hoy.slice(0, 7), ds = (r.calendario && r.calendario.dias) || [];
  const ade = ds.filter((d) => !d.paso && !d.festivo);
  const cal = r.calendario || {}, cap = cal.capacidad ? ds.length * cal.capacidad : 0;
  const cabe = (t) => (cap ? `${Math.round((t / cap) * 100)}% de lo que puede atender la cocina en el mes (${num(cap)})` : '');
  // the day in two (Eric, 19 Dec 2026): tours and tastings, and the restaurant, each against the sum of its days' goals
  const lado = (nombre, k) => ladoCifra(nombre, k);
  const ladoCifra = (nombre, k) => {
    const de = (d) => (k === 't' ? d.t || {} : { n: d.n, ref: d.ref, estimado: d.estimado });
    const paso = ds.filter((d) => d.paso && !d.cerrado), cont = paso.filter((d) => de(d).n != null), v = cont.reduce((s, d) => s + de(d).n, 0);
    const res = ade.reduce((s, d) => s + (de(d).n || 0), 0), aprox = cont.some((d) => de(d).estimado) ? '≈' : '';
    const metaP = cont.filter((d) => de(d).ref != null && !d.festivo).reduce((s, d) => s + de(d).ref, 0), metaA = ade.filter((d) => de(d).ref != null).reduce((s, d) => s + de(d).ref, 0);
    const pct = (a, b) => (b >= 4 ? Math.round((a / b) * 100) : null), color = (p) => (p == null ? C.tenue : p >= 100 ? VERDE_O : p >= 75 ? OSC.ambar : OSC.rojo);
    const sinC = paso.length && !cont.length ? `${sinConteoT(paso)}` : '';
    if (r.mes === m0) {
      const p = pct(v, metaP);
      return [nombre, `${aprox}${num(v + res)}`, `van para: ${num(v)} vinieron y ${num(res)} ${res === 1 ? 'reservado' : 'reservados'}`, p == null ? '' : `Los días que pasaron: ${p}% de su meta (${num(metaP)})`, color(p), null, k === 'r' ? cabe(v + res) : ''];
    }
    if (r.mes > m0) {
      const p = pct(res, metaA);
      return [nombre, num(res), metaA >= 4 ? `reservados; la meta a estas alturas es ${num(metaA)}` : res === 1 ? 'reservado' : 'reservados', p == null ? '' : `${p}% de la meta a estas alturas`, color(p), null, k === 'r' ? cabe(res) : ''];
    }
    if (sinC) return [nombre, 'Sin conteo', '', sinC, C.tenue, null, ''];
    const p = pct(v, metaP), est = cont.filter((d) => de(d).estimado).length;
    return [nombre, `${aprox}${num(v)}`, est === cont.length && est ? 'vinieron, estimado' : est ? `vinieron; ${est} ${est === 1 ? 'día estimado' : 'días estimados'}` : 'vinieron',
      p == null ? '' : `${p}% de la meta del mes (${num(metaP)})`, color(p), null, k === 'r' ? (est ? ESTIMADO_T : cabe(v)) : est ? ESTIMADO_TR : ''];
  };
  const ps = r.programas.filter((x) => x.estado !== 'idea'), activos = ps.filter((x) => x.estado === 'activo'), corriendo = activos.filter((x) => !x.empieza);
  const medidos = ps.filter((x) => x.logrado != null), meta = activos.reduce((s, x) => s + (x.metaPersonas || 0), 0), logrado = medidos.reduce((s, x) => s + x.logrado, 0);
  const empieza = activos.filter((x) => x.empieza).map((x) => x.desde).sort()[0];
  const lug = ['Lugares de los programas', num(logrado), meta ? `de una meta de ${num(meta)}${!medidos.length && empieza ? `; empiezan el ${fc(empieza)}` : ''}` : 'ningún programa tiene meta todavía', '', C.tenue, meta ? Math.min(1, logrado / meta) : null];
  const out = [lado('Recorridos y catas', 't'), lado('Restaurante', 'r'), lug];
  if (dinero) {
    const venta = ps.reduce((s, x) => s + ((x.numeros && (x.numeros.compras && x.numeros.compras.total != null ? x.numeros.compras.total : x.numeros.vendido && x.numeros.vendido.neto)) || 0), 0), pres = activos.reduce((s, x) => s + (x.presupuesto || 0), 0);
    const regalado = ps.reduce((s, x) => s + ((x.numeros && x.numeros.descuento && x.numeros.descuento.regalado) || 0), 0), metaP = activos.reduce((s, x) => s + (x.metaPesos || 0), 0);
    out.push(['Venta de los programas', miles(venta), metaP ? `de una meta de ${miles(metaP)}` : 'en las cuentas de sus invitados, sin IVA', `Presupuesto ${miles(pres)}${regalado ? `, ${miles(regalado)} en descuentos` : ''}`, C.tenue]);
  }
  const ideas = r.sugerencias.length + r.programas.filter((x) => x.estado === 'idea').length, futuro = r.mes > m0, n = futuro ? activos.length : corriendo.length;
  out.push(['Programas', num(n), futuro ? (n === 1 ? 'programado' : 'programados') : 'corriendo', `${num(ideas)} ${ideas === 1 ? 'idea' : 'ideas'} por revisar`, C.tenue]);
  return out;
}
function cifrasH(K, tel) {
  return `<div data-cifras style="display: flex; ${tel ? 'flex-direction: column;' : 'flex-wrap: wrap; row-gap: 16px; margin-left: -24px;'}">${K.map(([e, v, s, n, col, bar, ex, vc], i) => `<div style="${tel ? 'flex: none;' : 'flex: 1 1 210px;'} min-width: 0; ${tel ? `padding: 12px 0; border-top: 1px solid ${C.raya_b};` : `padding: 0 24px;${i ? ` border-left: 1px solid ${C.raya_b};` : ''}`}">
      <div style="font-size: 13px; color: ${C.tenue};">${esc(e)}</div>
      <div style="margin-top: 3px; line-height: 1.3;"><span class="cif tab" style="font-size: ${tel ? 26 : 30}px; font-weight: 650; line-height: 1.1;${vc ? ` color: ${vc};` : ''}">${esc(v)}</span> <span style="font-size: 14px; color: ${C.tenue};">${esc(s)}</span></div>
      ${bar != null ? `<span style="display: block; height: 6px; margin-top: 8px; border-radius: 3px; background: ${OSC.pista}; overflow: hidden;"><span style="display: block; height: 100%; width: ${Math.max(1, Math.round(bar * 100))}%; border-radius: 3px; background: ${C.papel};"></span></span>` : ''}
      ${n ? `<div style="margin-top: 6px; font-size: 13.5px; color: ${col};">${esc(n)}</div>` : ''}
      ${ex ? `<div style="margin-top: 3px; font-size: 13.5px; color: ${C.tenue};">${esc(ex)}</div>` : ''}
    </div>`).join('')}</div>`;
}
// The day cards (V10, Eric 18 Dec 2026: "V10 looks good on mobile... just standardize that"): one card on the phone and
// the computer. A strip on top carries the date and the colour of how the day goes; the number sits in the same spot on
// every card (or "Cerrado"); a holiday's name and the programs' letters sit at the bottom ("abbreviations on desktop too,
// because if you're running two programs, they're going to jumble").
/** The asterisk that opens how the kitchen's capacity was estimated (Eric: "a little asterisk there that we can click on"). */
// how the kitchen's capacity was estimated opens from a plain text link (Eric, 19 Dec 2026: the circled asterisk "seems
// really out of place... maybe a text link"); data-capacidad is what app.js listens for
const comoCap = (cap) => `<button type="button" data-capacidad style="display: inline-block; margin: -11px 0; padding: 11px 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: underline; text-underline-offset: 3px; cursor: pointer;">¿De dónde sale el ${num(cap)}?</button>`;
// the calendar's legend folds into one row, closed until opened (Eric, 19 Dec 2026: "make this whole section
// collapsible"); it stays as it was left when the calendar is drawn again for another day
let leyendaAbierta = false;
if (typeof document !== 'undefined') document.addEventListener('toggle', (e) => { if (e.target && e.target.matches && e.target.matches('details[data-leyenda]')) leyendaAbierta = e.target.open; }, true);
// version A of the colours (Eric, 18 Dec 2026: "Roll out A"): a day's strip says how far it is from its goal
const CORAL = '#ec8a73', VERDE_F = '#4fb06b';
const TIRA = { lejos: [CORAL, '#1c1a18'], cerca: [OSC.ambar, '#1c1a18'], meta: [VERDE_O, '#1c1a18'], arriba: [VERDE_F, '#1c1a18'], lleno: ['#e9e3d4', '#1c1a18'], normal: ['#6a6863', C.papel] };
const TEAL = '#8fd0d8', TEAL_F = 'rgba(143,208,216,.16)';
const siglaH = (c, g) => `<span style="display: inline-flex; align-items: center; justify-content: center; min-width: ${g ? 22 : 18}px; height: ${g ? 19 : 16}px; padding: 0 3px; box-sizing: border-box; border-radius: 4px; background: ${TEAL_F}; color: ${TEAL}; font-size: ${g ? 11.5 : 10.5}px; font-weight: 700; letter-spacing: .02em; line-height: 1;">${esc(c)}</span>`;
const ESTADO_T = { lejos: 'va atrás', cerca: 'va cerca', meta: 'en la meta', arriba: 'va adelante', lleno: 'casi lleno' };
const PASO_T = { lejos: 'lejos de la meta', cerca: 'cerca de la meta', meta: 'llegó a la meta', arriba: 'muy arriba de la meta', lleno: 'casi lleno' };
const nivelT = (d) => (d.nivel ? (d.paso ? PASO_T : ESTADO_T)[d.nivel] : '');
// a holiday or a day with a tie-in (Candelaria, San Valentín, a long weekend…): a sparkle and its name in rose, so it
// pops on the calendar (Eric, 18 Dec 2026) without taking a status colour
const ROSA = '#f2a6c4';
// private events (src/eventos.js): lavender, apart from every status colour and the days with a tie-in
const LILA = '#c9b8ec';
// from this share of what the kitchen can serve a day is "casi lleno" (src/calendario.js, LLENO)
const LLENO_F = 0.85;
const evPersonas = (d) => (d.eventos || []).reduce((t, x) => t + (x.personas || 0), 0);
const evTexto = (x) => `${x.que || 'Evento privado'} · ${num(x.personas)} ${x.personas === 1 ? 'persona' : 'personas'} · ${x.hora ? hora12(x.hora) : 'hora por confirmar'}`;
const chispa = (s, c = ROSA) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" style="flex: none;"><path fill="${c}" d="M12 1.5l2.6 7.9L22.5 12l-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z"/></svg>`;
const senal = (d) => d.festivo || d.senalado || null;
/** What a day's card and its summary say of it, in words (the card's label, the screen reader's). */
function diaTexto(d, r, ps) {
  const f = d.fecha, w = dow(f), crecer = Math.round(((r.calendario && r.calendario.crecer) ?? 0.15) * 100);
  if (d.cerrado) return `${mayus(fl(f))}${senal(d) ? `, ${senal(d)}` : ''}: cerrado`;
  const lado = (nombre, x) => {
    if (!x || x.n == null) return `${nombre}: ${d.sinConteo && nombre === 'restaurante' ? 'sin conteo' : 'sin dato'}`;
    const contra = x.ref == null || d.festivo ? '' : d.paso ? `, meta ${num(x.ref)}` : `, meta a estas alturas ${num(x.ref)}`;
    const niv = x.nivel ? `, ${(d.paso ? PASO_T : ESTADO_T)[x.nivel]}` : '';
    return `${nombre} ${x.estimado ? 'unas ' : ''}${num(x.n)}${contra}${niv}`;
  };
  const ev = (d.eventos || []).length ? `. Evento privado: ${num(evPersonas(d))} personas` : '';
  return `${mayus(fl(f))}${senal(d) ? `, ${senal(d)}` : ''}, ${d.paso ? 'vinieron' : 'reservados'}: ${lado('recorridos y catas', d.t)}; ${lado('restaurante', { n: d.n, ref: d.ref, nivel: d.nivel, estimado: d.estimado })}${d.paso ? '' : ` (las metas: un día normal más ${crecer}%)`}${ev}${ps.length ? `. ${ps.length === 1 ? 'Programa' : 'Programas'}: ${ps.map((x) => x.titulo).join(', ')}` : ''}`;
}
// The day in two, version C2 (Eric, 19 Dec 2026: "the little arrows kind of get lost", "not crazy about so much
// information density"; he picked C2 on the canvas «Pulso: el mes, tres maneras»): the restaurant is the day's big number,
// in the colour of how far it is from its goal; tours and tastings go under it in a pill with a glass, filled with theirs.
// Every box has the same height, sized for the busiest day ("I don't think they should grow"): the programs' letters and
// a private event under the numbers, a holiday or a day with a tie-in as a strip across the bottom. Dressed as a desk
// calendar's page (Eric, 19 Dec 2026, «C2 pulido · 3 · Hoja de calendario»): square boxes, the date in Bodoni on a darker
// band across the top, today's band filled in paper.
const VERDE_T = '#5cc77b';   // "muy arriba" as text: deeper than VERDE_O, and still 4.1:1 on the band's boxes
const NUM_C = { lejos: CORAL, cerca: OSC.ambar, meta: VERDE_O, arriba: VERDE_T, lleno: '#e9e3d4' };
const COPA = (s, c) => `<svg aria-hidden="true" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex: none;"><path d="M7 3h10l-.6 5.2A4.4 4.4 0 0 1 12 12.2 4.4 4.4 0 0 1 7.6 8.2z"/><path d="M12 12.2V20M8.5 20.5h7"/></svg>`;
const aprox = (x) => (x && x.estimado ? '<span style="font-size: .62em; font-weight: 600; margin-right: 1px;">≈</span>' : '');
/** Tours and tastings' pill: a glass and their number, filled with the colour of how far they are from their goal. */
function fichaT(t, apagado, tel) {
  const [bg, tx] = !apagado && t.nivel ? [NUM_C[t.nivel], '#1c1a18'] : ['rgba(241,236,223,.16)', C.papel];
  return `<span style="display: inline-flex; align-items: center; gap: 2px; height: ${tel ? 18 : 22}px; padding: 0 ${tel ? 5 : 8}px 0 ${tel ? 3 : 5}px; border-radius: 11px; background: ${bg}; color: ${tx};">${COPA(tel ? 11 : 14, tx)}<b class="cif tab" style="font-size: ${tel ? 13 : 15}px; line-height: 1;">${aprox(t)}${t.n == null ? '–' : num(t.n)}</b></span>`;
}
// the boxes' fixed height: the busiest day (three programs, a private event and a holiday) fits
const ALTO_DIA = { tel: 148, pc: 178 };
function diaH(d, r, o, S, tel, nc = 5) {
  const f = d.fecha, esHoy = f === o.hoy, ps = d.cerrado ? [] : corrEn(r, f), sel = !tel && o.dia === f, apagado = d.festivo || d.cerrado, t = d.t || {};
  const cabenC = tel ? 2 : 4, cods = ps.slice(0, ps.length > cabenC ? cabenC - 1 : cabenC).map((x) => siglaH(S.get(x.id) || '··', !tel)).join('')
    + (ps.length > cabenC ? `<span style="font-size: ${tel ? 10.5 : 11.5}px; font-weight: 650; color: ${C.tenue}; line-height: 17px;">+${ps.length - cabenC + 1}</span>` : '');
  const marco = apagado ? 'border: 1.5px dashed rgba(241,236,223,.32);' : `border: 1.5px solid ${sel ? C.papel : 'transparent'};`;
  const anillo = sel ? `box-shadow: 0 0 0 1px ${C.papel};` : '';
  const evN = evPersonas(d), evC = (d.eventos || []).length ? `<span style="max-width: 100%; box-sizing: border-box; padding: 1px ${tel ? 5 : 7}px; border-radius: 4px; background: ${LILA}; color: ${C.tinta}; font-size: ${tel ? 10.5 : 11}px; font-weight: 700; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${tel ? `Evento ${num(evN)}` : `Evento privado · ${num(evN)}`}</span>` : '';
  const lleno = d.nivel === 'lleno' && !apagado ? `<span style="font-size: ${tel ? 10.5 : 11}px; font-weight: 650; color: ${esHoy ? C.tinta : C.papel};">${tel ? 'lleno' : 'casi lleno'}</span>` : '';
  const nR = d.n == null ? '–' : num(d.n), colR = d.n == null ? C.tenue : !apagado && d.nivel ? NUM_C[d.nivel] : C.papel;
  const grande = `<b class="cif tab" style="font-size: ${tel ? (nR.length >= 3 ? 23 : 26) : (nR.length >= 3 ? 30 : 34)}px; line-height: 1; color: ${colR};">${aprox(d)}${nR}</b>`;
  const etiq = cods || evC ? `<span style="flex: none; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: ${tel ? 6 : 8}px 3px 0;">${cods ? `<span style="display: flex; gap: 3px; justify-content: center;">${cods}</span>` : ''}${evC}</span>` : '';
  const tira = senal(d) ? `<span style="flex: none; height: ${tel ? 20 : 24}px; display: flex; align-items: center; justify-content: center; gap: 4px; padding: 0 ${tel ? 3 : 6}px; background: rgba(242,166,196,.22); color: ${C.papel}; font-size: ${tel ? 10.5 : 12}px; font-weight: 650; white-space: nowrap; overflow: hidden;">${tel ? '' : chispa(10)}<span style="overflow: hidden; text-overflow: ellipsis;">${esc(senal(d))}</span></span>` : '';
  return `<button type="button" data-cal-dia="${f}"${tel ? '' : ` aria-pressed="${sel}"`} aria-label="${esc(diaTexto(d, r, ps))}" title="${esc(diaTexto(d, r, ps))}" style="position: relative; box-sizing: border-box; min-width: 0; height: ${tel ? ALTO_DIA.tel : ALTO_DIA.pc}px; padding: 0; ${marco} ${anillo} border-radius: 0; overflow: hidden; display: flex; flex-direction: column; background: ${d.cerrado ? 'transparent' : 'rgba(241,236,223,.06)'}; color: ${C.papel}; font: inherit; text-align: center; cursor: pointer;">
      <span style="flex: none; height: ${tel ? 24 : 28}px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 4px; padding: 0 ${tel ? 7 : 10}px; background: ${esHoy ? C.papel : 'rgba(0,0,0,.2)'}; color: ${esHoy ? C.tinta : d.cerrado ? C.tenue : C.papel};"><span style="display: inline-flex; align-items: baseline; gap: 6px; white-space: nowrap;"><span class="tab" style="font-family: 'Bodoni Moda', 'Bodoni 72', Didot, serif; font-weight: 500; font-variation-settings: 'opsz' 16; font-variant-numeric: lining-nums tabular-nums; font-size: ${tel ? 15 : 17}px; line-height: 1;">${Number(f.slice(8))}</span>${esHoy && !tel ? '<span style="font-size: 11.5px; font-weight: 650;">hoy</span>' : ''}</span>${lleno}</span>
      ${d.cerrado ? `<span style="flex: none; padding-top: ${tel ? 22 : 28}px; font-size: ${tel ? 'min(12px, 3.1vw)' : '14px'}; letter-spacing: ${tel ? '-.02em' : '0'}; font-weight: 650; color: ${C.tenue};">Cerrado</span>`
        : `<span style="flex: none; display: flex; flex-direction: column; align-items: center; gap: ${tel ? 5 : 7}px; padding-top: ${tel ? 9 : 10}px;">${grande}${fichaT(t, apagado, tel)}</span>`}
      ${etiq}<span style="flex: 1 1 0; min-height: 0;"></span>${tira}</button>`;
}
/** The day picked on a computer: today when it is in the month, else its first day ahead; none for a month gone by. */
export function diaElegido(r, o) {
  const ds = (r.calendario && r.calendario.dias) || [];
  if (o.dia && ds.some((d) => d.fecha === o.dia)) return o.dia;
  const h = ds.find((d) => d.fecha === o.hoy) || ds.find((d) => d.fecha > o.hoy && !d.cerrado);
  return h ? h.fecha : null;
}
const HOJA_T = { lejos: ['Va atrás', CORAL, '#1c1a18'], cerca: ['Va cerca de la meta', OSC.ambar, '#1c1a18'], meta: ['En la meta', VERDE_O, '#1c1a18'], arriba: ['Va adelante', VERDE_F, '#1c1a18'], lleno: ['Casi lleno', '#e9e3d4', '#1c1a18'] };
const HOJA_P = { lejos: ['Lejos de la meta', CORAL, '#1c1a18'], cerca: ['Cerca de la meta', OSC.ambar, '#1c1a18'], meta: ['Llegó a la meta', VERDE_O, '#1c1a18'], arriba: ['Muy arriba de la meta', VERDE_F, '#1c1a18'], lleno: ['Casi lleno', '#e9e3d4', '#1c1a18'] };
/** One day's summary (V10): how it goes against its goal and its room, its bookings by time (det: /api/programa/dia,
 *  null while it loads), its programs and, for a day behind with none, the ideas that fit its weekday. */
export function resumenDia(f, r, o, det, tel) {
  const cal = r.calendario || {}, d = (cal.dias || []).find((x) => x.fecha === f); if (!d) return '';
  const w = dow(f), ps = corrEn(r, f), S = o.S || siglas(r), crecer = Math.round((cal.crecer ?? 0.15) * 100), cap = cal.capacidad || 0;
  const k = dias(o.hoy, f), cuando = k === 0 ? 'Hoy' : k === 1 ? 'Mañana' : k === -1 ? 'Ayer' : k < 0 ? `Hace ${-k} días` : `En ${k} días`;
  const [bt, bf, btx] = d.cerrado ? ['Cerrado', 'transparent', C.papel] : d.festivo ? [d.festivo, 'transparent', C.papel] : [null];
  const badge = bt ? `<span style="flex: none; padding: 5px 10px; border-radius: 999px; background: ${bf}; color: ${btx}; font-size: 13px; font-weight: 650;${bf === 'transparent' ? ' border: 1px solid rgba(241,236,223,.4);' : ''}">${esc(bt)}</span>` : '';
  const col = (cal.columnas || []).find((c) => c.dia === w) || {}, promT = (x) => (x != null ? num(x) : null);
  let cifra = '', barraH = '';
  if (d.cerrado) cifra = `<p style="margin: 0; font-size: 15px; color: ${C.tenue};">Cerrado ese día.${d.paso ? ' No hubo ventas en los puntos de venta.' : ''}</p>`;
  else {
    // the day in two: each side with its goal, how far it is, and what it is made of
    const t = d.t || {}, R = { n: d.n, ref: d.ref, nivel: d.nivel, estimado: d.estimado };
    const chipN = (x) => { const h = x.nivel && !d.festivo ? (d.paso ? HOJA_P : HOJA_T)[x.nivel] : null; return h ? `<span style="flex: none; padding: 3px 9px; border-radius: 999px; background: ${h[1]}; color: ${h[2]}; font-size: 12.5px; font-weight: 650;">${esc(h[0])}</span>` : ''; };
    const metaT = (x, prom, sueleT) => (x.ref == null || x.ref < 1 || d.festivo ? '' : d.paso ? `meta ${num(x.ref)}${prom ? ` (un ${DIAS[w]} promedio, ${prom}, más ${crecer}%)` : ''}` : `meta a estas alturas ${num(x.ref)}${sueleT || ''}`);
    const bloque = (ic, nombre, x, color, prom, detalle, sueleT) => `<div style="display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: 10px; background: rgba(0,0,0,.14);">
        <span style="display: flex; align-items: center; gap: 7px; font-size: 13.5px; color: ${C.tenue};">${ic}${nombre}</span>
        <span style="display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px;"><span class="cif tab" style="font-size: 30px; font-weight: 650; line-height: 1.1; color: ${color};">${x.n == null ? '–' : `${x.estimado ? '≈' : ''}${num(x.n)}`}</span><span style="font-size: 14px; color: ${C.tenue};">${esc(metaT(x, prom, sueleT))}</span>${chipN(x)}</span>
        ${detalle ? `<span style="font-size: 14px; line-height: 1.45;">${esc(detalle)}</span>` : ''}</div>`;
    const copa = svg('<path d="M7 3h10l-.6 5.2A4.4 4.4 0 0 1 12 12.2 4.4 4.4 0 0 1 7.6 8.2z"/><path d="M12 12.2V20M8.5 20.5h7"/>', 15), cubiertos = svg('<path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M9 3v5"/><path d="M17 21V3c-2 1.5-3 4-3 7v3h3"/>', 15);
    const partes = (xs) => xs.filter(([, n]) => n > 0).map(([a, n]) => `${a} ${num(n)}`).join(' · ');
    const faltanW = t.wansoft != null ? t.n - t.wansoft : 0;
    const detT = d.paso ? (t.wansoft != null ? `${partes([['Recorrido', t.rec], ['cata', t.cat]]) || 'Ninguno'} cobrados en Wansoft${faltanW > 0 ? `, más ${num(faltanW)} que pagaron en Rezdy y no se cobraron (estimado)` : ''}.`
      : t.prepago != null ? `${num(t.prepago)} con reserva pagada en Rezdy; los demás, estimados con lo que Wansoft vendió de recorridos y catas en ese periodo.` : partes([['Recorrido', t.rec], ['cata', t.cat]]))
      : partes([['Recorrido', t.rec], ['cata', t.cat]]);
    const detR = d.paso ? (d.estimado ? `Estimado: ${num(d.mesas)} ${d.mesas === 1 ? 'cuenta' : 'cuentas'} de restaurante × ${String(d.porCuenta).replace(/(\.\d)0$/, '$1')} personas por cuenta, lo que cuenta Parrot los ${DIAS_P[w]} desde el 4 de noviembre (antes guardaba 1 persona por cuenta)${d.fuera ? `, más ${num(d.fuera)} de picnic y maridaje` : ''}.${d.conReserva ? ` ${num(d.conReserva)} ${d.conReserva === 1 ? 'persona llegó' : 'personas llegaron'} con reserva de OpenTable.` : ''}`
      : d.sinConteo ? `${[d.cuentas ? `Abrimos: ${num(d.cuentas)} ${d.cuentas === 1 ? 'cuenta cobrada' : 'cuentas cobradas'} en Parrot` : 'Abrimos', d.conReserva ? `${num(d.conReserva)} ${d.conReserva === 1 ? 'persona llegó' : 'personas llegaron'} con reserva de OpenTable` : ''].filter(Boolean).join(' y ')}. ${sinConteoT([d])}` : '')
      : partes([['Mesas', d.enMesas], ['menú maridaje', d.maridaje], ['picnic', d.picnic]]);
    const sueleR = !d.paso && d.metaDia >= 1 ? `; el día debería terminar con ${num(d.metaDia)}` : '', sueleTt = !d.paso && t.metaDia >= 1 ? `; el día debería terminar con ${num(t.metaDia)}` : '';
    cifra = `<div style="display: flex; flex-direction: column; gap: 8px;">${bloque(cubiertos, 'Restaurante', R, C.papel, promT(col.p), detR, sueleR)}${bloque(copa, 'Recorridos y catas', t, C.papel, promT(col.t), detT, sueleTt)}</div>`;
    if (cap && d.n != null) {
      const pc = (x) => Math.max(0, Math.min(100, (x / cap) * 100)), colB = (TIRA[d.nivel] && d.nivel !== 'lleno' ? TIRA[d.nivel][0] : C.papel), n = d.n;
      barraH = `<div style="display: flex; flex-direction: column; gap: 6px;">
        <div role="img" aria-label="${esc(`La cocina: ${num(n)} de ${num(cap)} que puede atender al día`)}" style="position: relative; height: 12px; border-radius: 6px; background: rgba(241,236,223,.14);"><span style="position: absolute; left: 0; top: 0; bottom: 0; width: ${Math.max(1, pc(n))}%; border-radius: 6px; background: ${colB};"></span><span style="position: absolute; left: ${pc(LLENO_F * cap)}%; top: -4px; bottom: -4px; border-left: 2px solid ${C.papel};"></span></div>
        <div style="font-size: 13px; line-height: 1.4; color: ${C.tenue};">La cocina: ${num(n)} de ${num(cap)} que puede atender al día. Casi lleno desde ${num(Math.round(LLENO_F * cap))}. Los recorridos y catas no cuentan para la cocina. ${comoCap(cap)}</div></div>`;
    }
  }
  const fila = (a, b) => `<div style="display: flex; gap: 12px; align-items: baseline; padding: 9px 0; border-top: 1px solid ${C.raya_b};"><span class="tab" style="flex: none; width: 46px; font-weight: 650;">${a}</span><span style="flex: 1; min-width: 0; line-height: 1.4;">${b}</span></div>`;
  let res;
  if (!det) res = `<p style="margin: 6px 0 0; color: ${C.tenue};">Cargando las reservaciones…</p>`;
  else if (det.error) res = `<p style="margin: 6px 0 0; color: ${C.tenue};">No se pudieron leer: ${esc(det.error)}</p>`;
  else {
    const filas = det.horas.map((h) => fila(h.hora || '–', `${h.reservas ? `${h.reservas} ${h.reservas === 1 ? 'reserva' : 'reservas'}, ${num(h.personas)} ${h.personas === 1 ? 'persona' : 'personas'}` : 'Sin reserva en OpenTable'}${h.experiencias.length ? ` <span style="color: ${C.tenue};">· ${esc(h.experiencias.map((e) => `${e.nombre}${e.n > 1 ? ` (${e.n})` : ''}`).join(', '))}</span>` : ''}`)).join('');
    const pie = [d.paso || k === 0 ? (det.sinReservar ? `Llegaron sin reservar: ${det.sinReservar.visitas} ${det.sinReservar.visitas === 1 ? 'mesa' : 'mesas'}, ${num(det.sinReservar.personas)} personas.` : '') : 'Sin contar a quien llega sin reservar.',
      det.noLlegaron ? `No llegaron: ${det.noLlegaron}.` : ''].filter(Boolean).join(' ');
    res = `${filas || `<p style="margin: 6px 0 0; color: ${C.tenue};">${d.paso ? 'No hubo reservaciones.' : 'Nada reservado todavía.'}</p>`}${pie ? `<div style="font-size: 13px; color: ${C.tenue}; padding-top: 6px;">${esc(pie)}</div>` : ''}`;
  }
  const evs = d.eventos || [], quitar = (x) => (o.puede ? `<button type="button" data-evento-quitar="${x.id}" aria-label="Quitar el evento: ${esc(evTexto(x))}" style="flex: none; min-height: 36px; padding: 0 12px; border-radius: 8px; border: 1px solid rgba(241,236,223,.35); background: transparent; color: ${C.papel}; font: inherit; font-size: 13px; cursor: pointer;">Quitar</button>` : '');
  const campoE = (t, inp) => `<label style="display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: ${C.tenue};">${t}${inp}</label>`, entrada = 'min-height: 44px; box-sizing: border-box; padding: 0 12px; border-radius: 8px; border: 1px solid rgba(241,236,223,.35); background: rgba(241,236,223,.08); color: #f1ecdf; font: inherit; font-size: 15px; width: 100%;';
  const formE = o.puede && !d.paso ? `<details${evs.length ? '' : ' style="margin-top: 2px;"'}><summary style="min-height: 40px; display: inline-flex; align-items: center; cursor: pointer; font-size: 14px; font-weight: 650; color: ${LILA};">Agregar evento privado</summary>
      <form data-evento-form="${f}" style="display: flex; flex-direction: column; gap: 10px; padding-top: 8px;">
        ${campoE('Qué es', `<input name="que" maxlength="60" placeholder="Cumpleaños, boda, empresa…" style="${entrada}">`)}
        <div style="display: flex; flex-direction: column; gap: 10px;">${campoE('Personas', `<input name="personas" type="number" inputmode="numeric" min="1" max="2000" required style="${entrada}">`)}${campoE('Hora (si ya se sabe)', `<input name="hora" type="time" style="${entrada}">`)}</div>
        <button type="submit" style="min-height: 44px; border-radius: 10px; border: 0; background: ${LILA}; color: ${C.tinta}; font: inherit; font-size: 15px; font-weight: 650; cursor: pointer;">Guardar evento</button>
      </form></details>` : '';
  const evH = evs.length || formE ? `<div>${evs.length ? `<div style="font-size: 14px; font-weight: 650; margin-bottom: 4px;">${evs.length === 1 ? 'Evento privado' : 'Eventos privados'}</div>` : ''}${evs.map((x) => `<div style="display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid ${C.raya_b};"><span aria-hidden="true" style="flex: none; width: 10px; height: 10px; border-radius: 3px; background: ${LILA};"></span><span style="flex: 1; min-width: 0; font-size: 15px; line-height: 1.35;">${esc(evTexto(x))}</span>${quitar(x)}</div>`).join('')}${evs.length && !d.paso ? `<div style="font-size: 13px; color: ${C.tenue}; padding: 4px 0 6px;">Con las reservaciones, la cocina atiende ${num((d.n || 0) + evPersonas(d))} personas ese día.</div>` : ''}${formE}</div>` : '';
  const progH = ps.length ? `<div><div style="font-size: 14px; font-weight: 650; margin-bottom: 4px;">${ps.length === 1 ? 'Programa ese día' : 'Programas ese día'}</div>${ps.map((x) => `<a href="#" data-llave="${esc(llave(x))}" style="display: flex; align-items: center; gap: 8px; min-height: 44px; color: ${C.papel}; text-decoration: none;">${siglaH(S.get(x.id) || '··', true)}<span style="text-decoration: underline; text-underline-offset: 3px;">${esc(x.titulo)}</span>${x.horaDesde ? `<span style="font-size: 13px; color: ${C.tenue};">${esc(horario(x))}</span>` : ''}</a>`).join('')}</div>` : '';
  const ideas = !d.paso && !d.cerrado && !d.festivo && (d.estado === 'atras' || (d.t && d.t.estado === 'atras')) && !ps.length
    ? elementos(r, { pestana: 'ideas', objetivo: '', hoy: o.hoy }).filter((x) => !(x.dias || []).length || x.dias.includes(w)).slice(0, 3) : [];
  const ideasH = ideas.length ? `<div style="padding: 12px 14px; border-radius: 10px; background: rgba(230,183,104,.14); font-size: 14px; line-height: 1.45;">Para un ${DIAS[w]} que va atrás: ${y(ideas.map((x) => `<a href="#" data-llave="${esc(llave(x))}" style="color: ${C.papel}; font-weight: 650;">${esc(x.titulo)}</a>`))}.</div>` : '';
  const boton = (fuerte, href, t, lista) => `<a href="${href}"${lista ? ' data-a-lista' : ''} style="flex: ${tel ? '0 0 auto' : '1 1 190px'}; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; padding: 0 14px; border-radius: 10px; font-size: 14.5px; white-space: nowrap; font-weight: 650; text-decoration: none; ${fuerte ? `background: ${C.papel}; color: #1c1a18;` : `border: 1px solid rgba(241,236,223,.35); color: ${C.papel};`}">${t}</a>`;
  return `<div data-resumen-dia="${f}" style="display: flex; flex-direction: column; gap: 16px; color: ${C.papel};">
    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;"><div><div style="font-size: 13px; color: ${C.tenue};">${cuando}</div><h2 class="bodoni" style="margin: 2px 0 0; font-size: ${tel ? 26 : 28}px; font-weight: 400; line-height: 1.1;">${esc(mayus(fl(f)))}</h2>${d.senalado ? `<div style="display: inline-flex; align-items: center; gap: 6px; margin-top: 4px; font-size: 14px; font-weight: 650; color: ${ROSA};">${chispa(12)}<span>${esc(d.senalado)}${ps.length ? '' : `<span style="font-weight: 400; color: ${C.tenue};">, sin programa todavía</span>`}</span></div>` : ''}</div>${badge}</div>
    ${cifra}${barraH}
    <div><div style="font-size: 14px; font-weight: 650; margin-bottom: 2px;">Reservaciones</div>${res}</div>
    ${evH}${progH}${ideasH}
    <div style="display: flex; gap: 8px;${tel ? ' flex-direction: column;' : ' flex-wrap: wrap;'}">${boton(true, `#/reservas/${f}`, 'Abrir el día en Reservas')}${!d.paso ? boton(false, o.ruta({ mes: r.mes, pestana: 'ideas' }), `Ver las ideas de ${nombreMes(r.mes)}`, true) : ''}</div>
  </div>`;
}
function calendarioH(r, o, tel) {
  const cal = r.calendario; if (!cal || !cal.dias.length) return '';
  const S = o.S || siglas(r), mes = nombreMes(r.mes), por = new Map(cal.dias.map((d) => [d.fecha, d])), cols = cal.columnas, flojos = (r.contexto && r.contexto.flojos) || [];
  const ini = `${r.mes}-01`, fin = finDeMes(r.mes), filas = [];
  for (let l = masD(ini, -((dow(ini) + 6) % 7)); l <= fin; l = masD(l, 7))
    for (const c of cols) { const f = masD(l, (c.dia + 6) % 7), d = f.slice(0, 7) === r.mes ? por.get(f) : null; filas.push(d ? diaH(d, r, o, S, tel, cols.length) : '<span aria-hidden="true"></span>'); }
  const crecer = Math.round((cal.crecer ?? 0.15) * 100), metaDe = (x) => (x == null ? null : Math.round(x * (1 + crecer / 100)));
  // each weekday's goals: the restaurant's, then tours and tastings' after a glass (as on the boxes)
  const cab = cols.map(({ dia, p, t }) => `<span style="text-align: center; font-size: ${tel ? 12.5 : 13}px; font-weight: 650; line-height: 1.25;">${DIAS_C[dia]}<span class="tab" style="display: flex; justify-content: center; align-items: center; gap: 4px; font-size: ${tel ? 10.5 : 11.5}px; font-weight: 400; color: ${C.tenue}; white-space: nowrap;">${p != null || t != null ? `${tel ? '' : 'meta '}<b style="font-weight: 700; color: ${C.papel};">${p != null ? num(metaDe(p)) : '–'}</b><span style="display: inline-flex; align-items: center; gap: 1px;">${COPA(tel ? 10 : 11, C.tenue)}<b style="font-weight: 700; color: ${C.papel};">${t != null ? num(metaDe(t)) : '–'}</b></span>` : '&nbsp;'}${!tel && flojos.includes(dia) ? ' · flojo' : ''}</span></span>`).join('');
  const ade = cal.dias.filter((d) => !d.paso && !d.cerrado), xs = ade.length ? ade : cal.dias;
  const cuenta = (k) => { const e = (d) => (k === 'r' ? d.estado : d.t && d.t.estado); return [xs.filter((d) => e(d) === 'atras').length, xs.filter((d) => e(d) === 'adelante').length]; };
  const [at, ad] = cuenta('r'), [atT, adT] = cuenta('t'), ll = xs.filter((d) => d.estado === 'lleno').length;
  const lado = (nombre, a, b, col) => (a || b ? `<span style="white-space: nowrap;"><b style="font-weight: 650; color: ${col};">${nombre}:</b> ${ade.length ? `<b style="font-weight: 650; color: ${CORAL};">${a} atrás</b>, <b style="font-weight: 650; color: ${VERDE_O};">${b} adelante</b>` : `${a} por debajo, ${b} por encima`}</span>` : '');
  const cuentaT = [lado('Restaurante', at, ad, C.papel), lado('Recorridos y catas', atT, adT, C.papel), ll && ade.length ? `<b style="font-weight: 650; color: ${C.papel};">${ll} casi ${ll === 1 ? 'lleno' : 'llenos'}</b>` : ''].filter(Boolean).join(' · ');
  // the days ahead behind their goal, on either side, with no program
  const sin = ade.filter((d) => !d.festivo && (d.estado === 'atras' || (d.t && d.t.estado === 'atras')) && !corrEn(r, d.fecha).length);
  const cual = (d) => (d.estado === 'atras' && d.t && d.t.estado === 'atras' ? 'los dos' : d.estado === 'atras' ? 'restaurante' : 'recorridos');
  const sinH = !sin.length ? '' : `<p style="margin: 0; font-size: 14px; line-height: 1.45;"><b style="font-weight: 650; color: ${CORAL};">Van atrás sin programa:</b> ${esc(y(sin.slice(0, 8).map((d) => `${DIAS_C[dow(d.fecha)]} ${Number(d.fecha.slice(8))} (${cual(d)})`)))}${sin.length > 8 ? ` y ${sin.length - 8} más` : ''}. <a href="${o.ruta({ mes: r.mes, pestana: 'ideas' })}" data-a-lista style="color: ${C.papel}; text-decoration: underline; text-underline-offset: 3px;">Ver las ideas de ${mes}</a></p>`;
  // the days with a tie-in still ahead that no program uses (Eric: "realize that there's no special event or program
  // planned for a day that could probably have a tie-in")
  const libres = cal.dias.filter((d) => !d.paso && !d.cerrado && d.fecha.slice(0, 7) === r.mes && senal(d) && !corrEn(r, d.fecha).length);
  // one on a closed day counts as covered when a program of the month names it (Tamales y tintos: "La Candelaria: …")
  const nombra = (n) => r.programas.some((p) => p.estado === 'activo' && `${p.titulo} ${p.gancho || ''}`.toLowerCase().includes(n.toLowerCase()));
  const cerr = (cal.fuera || []).filter((x) => x.fecha >= o.hoy && !nombra(x.nombre));
  const senH = !libres.length && !cerr.length ? '' : `<p style="margin: 0; font-size: 14px; line-height: 1.45;"><b style="display: inline-flex; align-items: center; gap: 5px; font-weight: 650; color: ${ROSA};">${chispa(12)}Días señalados sin programa:</b> ${esc(y([...libres.map((d) => ({ f: d.fecha, t: `${senal(d)} (${DIAS_C[dow(d.fecha)]} ${Number(d.fecha.slice(8))})` })), ...cerr.map((x) => ({ f: x.fecha, t: `${x.nombre} (${DIAS_C[dow(x.fecha)]} ${Number(x.fecha.slice(8))}, cerramos)` }))].sort((a, b) => a.f.localeCompare(b.f)).map((x) => x.t)))}.${sinH ? '' : ` <a href="${o.ruta({ mes: r.mes, pestana: 'ideas' })}" data-a-lista style="color: ${C.papel}; text-decoration: underline; text-underline-offset: 3px;">Ver las ideas de ${mes}</a>`}</p>`;
  const sw = (f, c, t, punt) => `<span style="display: inline-flex; align-items: center; gap: 6px;"><span style="width: 16px; height: 10px; box-sizing: border-box; border-radius: 3px; background: ${f};${punt ? ` border: 1px dashed ${c};` : ''}"></span>${t}</span>`;
  const muestra = (col, n, t) => `<span style="display: inline-flex; align-items: center; gap: 6px;"><b class="cif tab" style="min-width: 20px; text-align: center; font-size: 15px; line-height: 1; color: ${col};">${n}</b>${t}</span>`;
  const conTira = cal.dias.some((d) => senal(d)), conEv = cal.dias.some((d) => (d.eventos || []).length);
  const leyC = `<div style="display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 12.5px; line-height: 1.4; color: ${C.tenue};">`
    + `<span style="display: inline-flex; align-items: center; gap: 6px;"><b class="cif tab" style="font-size: 17px; line-height: 1; color: ${C.papel};">25</b>restaurante</span>`
    + `<span style="display: inline-flex; align-items: center; gap: 6px;">${fichaT({ n: 12, nivel: 'meta' }, false, true)}recorridos y catas</span><span style="flex-basis: 100%; height: 0;"></span>`
    + muestra(CORAL, 8, 'lejos de su meta: empújalo') + muestra(OSC.ambar, 25, 'cerca') + muestra(VERDE_O, 41, 'llegó a su meta') + muestra(VERDE_T, 85, 'muy arriba')
    + (ll || cal.dias.some((d) => d.nivel === 'lleno') ? muestra('#e9e3d4', num(Math.round(LLENO_F * (cal.capacidad || 150))), 'casi lleno para la cocina: no lo promuevas') : '')
    + `<span style="flex-basis: 100%; height: 0;"></span>`
    + (conEv ? `<span style="display: inline-flex; align-items: center; gap: 6px;"><span style="padding: 1px 6px; border-radius: 4px; background: ${LILA}; color: ${C.tinta}; font-size: 10.5px; font-weight: 700;">Evento</span>evento privado</span>` : '')
    + (conTira ? `<span style="display: inline-flex; align-items: center; gap: 6px;"><span style="display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 7px; border-radius: 3px; background: rgba(242,166,196,.22); color: ${C.papel}; font-size: 11px; font-weight: 650;">${chispa(9)}Navidad</span>festivo o día señalado</span>` : '')
    + sw('transparent', 'rgba(241,236,223,.5)', 'borde punteado: sin meta (festivo, cerrado o sin conteo)', true)
    + `<span style="flex-basis: 100%;">Antes de hoy, los que vinieron; de hoy en adelante, los reservados (más los que lleguen sin reserva). Cada lado tiene su meta, un día normal más ${crecer}% (arriba, en cada columna); en la ficha de la copa, el color es el fondo. Lejos es menos de tres cuartos de la meta; muy arriba, un cuarto o más por encima.${cal.capacidad ? ` Solo el restaurante cuenta para la cocina, que puede atender unas ${num(cal.capacidad)} personas al día. ${comoCap(cal.capacidad)}` : ''} «≈» es estimado: Parrot no guardó cuántas personas había en cada mesa antes del 4 de noviembre, y de los recorridos y catas antes de 2024 y del 3 de mayo al 9 de agosto de 2026 solo quedan los totales del año. Las letras son las de cada programa. Toca un día para ver su resumen.</span></div>`;
  const ley = `<details data-leyenda${leyendaAbierta ? ' open' : ''} style="border-top: 1px solid ${C.raya_b};"><style>details[data-leyenda] > summary { list-style: none; } details[data-leyenda] > summary::-webkit-details-marker { display: none; } details[data-leyenda][open] .ley-flecha { transform: rotate(180deg); }</style>
    <summary style="min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 14px; font-weight: 650; color: ${C.papel}; cursor: pointer;">Cómo leer el calendario<svg class="ley-flecha" aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex: none; transition: transform .15s;"><path d="M6 9l6 6 6-6"/></svg></summary>
    <div style="padding: 2px 0 8px;">${leyC}</div></details>`;
  const celdas = `<div role="group" aria-label="${mayus(mes)}, día por día" style="display: grid; grid-template-columns: repeat(${cols.length}, minmax(0, 1fr)); gap: ${tel ? 4 : 8}px;${tel ? ' margin: 0 -4px;' : ''}">`;
  const cabeza = `<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 4px 12px; flex-wrap: wrap;"><span style="font-size: 16px; font-weight: 650;">${mayus(mes)}, día por día</span>${cuentaT ? `<span style="font-size: 13.5px; color: ${C.tenue};">${cuentaT}</span>` : ''}</div>`;
  if (tel) return `<div data-calendario style="padding-top: 16px; border-top: 1px solid ${C.raya_b}; display: flex; flex-direction: column; gap: 10px;">${cabeza}${celdas}${cab}${filas.join('')}</div>${sinH}${senH}${ley}</div>`;
  // a computer (V10, Eric: "align this card with the top of the calendar cards"): one grid, so the day's box starts on the
  // cards' first row; above it, its title with arrows to the day before and after, on the rows of the month's title and
  // of the weekdays. Under 1024 px wide it goes under the calendar.
  const f = diaElegido(r, o), ds = cal.dias.filter((d) => d.fecha.slice(0, 7) === r.mes), i = ds.findIndex((d) => d.fecha === f);
  const flecha = (paso, aria, ic) => { const d = ds[i + paso]; return `<button class="titulo-b" type="button" aria-label="${aria}"${d ? ` data-cal-dia="${d.fecha}"` : ' disabled'} style="width: 36px; height: 36px;${d ? '' : ' opacity: .35;'}">${ic}</button>`; };
  return `<div data-calendario class="cal10" style="margin-top: 24px; padding-top: 16px; border-top: 1px solid ${C.raya_b};"><style>
    .cal10 { width: 100%; box-sizing: border-box; display: grid; grid-template-columns: minmax(0, 1.85fr) minmax(320px, 1fr); column-gap: 28px; row-gap: 10px; align-items: center; justify-items: stretch; }
    .cal10 > * { min-width: 0; width: 100%; box-sizing: border-box; }
    .cal10 > .c1 { grid-column: 1; grid-row: 1; } .cal10 > .c2 { grid-column: 1; grid-row: 2; } .cal10 > .c3 { grid-column: 1; grid-row: 3; } .cal10 > .c4 { grid-column: 1; grid-row: 4; }
    .cal10 > .d1 { grid-column: 2; grid-row: 1; } .cal10 > .d2 { grid-column: 2; grid-row: 2; } .cal10 > .d3 { grid-column: 2; grid-row: 3 / span 2; align-self: start; }
    @media (max-width: 1023px) { .cal10 { grid-template-columns: minmax(0, 1fr); } .cal10 > * { grid-column: 1 !important; grid-row: auto !important; } .cal10 > .d1 { order: 5; margin-top: 14px; } .cal10 > .d2 { display: none; } .cal10 > .d3 { order: 6; } .cal10 > .c4 { order: 4; } }
  </style>
    <div class="c1">${cabeza}</div>
    <div class="c2" aria-hidden="true" style="display: grid; grid-template-columns: repeat(${cols.length}, minmax(0, 1fr)); gap: 8px;">${cab}</div>
    <div class="c3">${celdas}${filas.join('')}</div></div>
    <div class="c4" style="display: flex; flex-direction: column; gap: 10px; padding-top: 2px;">${sinH}${senH}${ley}</div>
    <div class="d1" style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><span style="font-size: 16px; font-weight: 650;">El día</span>${f ? `<span style="display: flex; gap: 6px;">${flecha(-1, 'Día anterior', IC.izq(18))}${flecha(1, 'Día siguiente', IC.der(18))}</span>` : ''}</div>
    <div class="d2" style="font-size: 12.5px; line-height: 1.35; color: ${C.tenue};">Toca otro día, o pasa de uno a otro con las flechas.</div>
    <aside class="d3" data-dia-panel aria-label="El día elegido" style="min-width: 0; box-sizing: border-box; padding: 20px 22px; border-radius: 12px; background: rgba(241,236,223,.06);">${f ? resumenDia(f, r, { ...o, S }, null, false) : `<p style="margin: 0; color: ${C.tenue};">Toca un día para ver su resumen.</p>`}</aside>
  </div>`;
}
/** The computer's calendar and its day panel, drawn again when another day is picked. */
export const calendarioBanda = (r, o) => calendarioH(r, o, false);
/** The phone's month tabs: the months by name, scrolled sideways (app.js brings the one in view to the front). */
function mesesTel(r, o) {
  return `<nav data-meses aria-label="Meses" style="display: flex; overflow-x: auto; scrollbar-width: none; margin: 0 -16px; padding: 0 6px; border-bottom: 1px solid ${C.raya_b};">${meses12(o.hoy).map((m) => {
    const on = m === r.mes;
    return `<a href="${o.ruta({ mes: m, pestana: o.pestana })}" data-mes-tab="${m}"${on ? ' aria-current="page"' : ''} aria-label="${mayus(nombreMes(m))} de ${m.slice(0, 4)}" style="flex: none; display: inline-flex; align-items: center; min-height: 46px; padding: 0 11px; font-size: 15px; font-weight: ${on ? 700 : 550}; color: ${on ? C.papel : '#ddd7ca'}; white-space: nowrap;${on ? ` box-shadow: inset 0 -3px 0 ${C.papel};` : ''}">${pestanaMes(m, o.hoy)}</a>`; }).join('')}</nav>`;
}

/** The four months from this one: the page's views. */
/** The page's months: this one and the next eleven (Eric, 17 Dec 2026: plan the programming calendar a year ahead). */
const meses12 = (hoy) => Array.from({ length: 12 }, (_, n) => { const [a, m] = hoy.slice(0, 7).split('-').map(Number), d = new Date(Date.UTC(a, m - 1 + n, 1)); return d.toISOString().slice(0, 7); });
/** A month's tab: its short name, with the year on the first month of the next one ("Ene 2027"). */
const pestanaMes = (m, hoy) => `${mayus(MES_C[Number(m.slice(5)) - 1])}${m.slice(5) === '01' && m.slice(0, 4) !== hoy.slice(0, 4) ? ` ${m.slice(0, 4)}` : ''}`;
export function pagina(r, o) {
  o = { ...o, S: siglas(r) };
  const { tel, puede, hoy } = o, ruta = o.ruta, mes = nombreMes(r.mes);
  const pest = PESTANAS.map(([k, t]) => [k, t, k === 'semana' ? (o.anio ? pendientes(o.anio, hoy).length : '') : cuenta(r, k, o)]);
  const semana = o.pestana === 'semana', total = semana ? 0 : elementos(r, { ...o, filtro: { anio: (o.filtro || {}).anio } }).length, n = semana ? 0 : elementos(r, o).length;
  const objetivos = Object.keys(OBJ).map((k) => [k, OBJ[k], elementos(r, { pestana: o.pestana, objetivo: k, hoy }).length]).filter(([, , n]) => n);
  const items = grupos(r, o), selK = o.sel || '';
  if (tel) return paginaTel(r, o, { mes, pest, objetivos, items, semana, total, n });
  const flecha = (aria, ic, m) => `<button class="titulo-b" type="button" aria-label="${aria}" data-mes="${m}">${ic}</button>`;
  const vistas = meses12(hoy).map((m) => `<a class="hb-v${m === r.mes ? ' hb-v-on' : ''}" href="${ruta({ mes: m, pestana: o.pestana })}" data-mes="${m}"${m === r.mes ? ' aria-current="page"' : ''} aria-label="${mayus(nombreMes(m))} de ${m.slice(0, 4)}">${pestanaMes(m, hoy)}</a>`).join('');
  const acciones = puede ? `<div class="hb-acc"><button class="hb-b" type="button" data-proponer${r.mes < hoy.slice(0, 7) ? ' disabled' : ''} style="background: transparent; cursor: pointer;">${IC.chispa(17)}Proponer con Claude</button><button class="hb-b" type="button" data-nuevo style="background: #f1ecdf; border-color: #f1ecdf; color: #1c1a18; cursor: pointer;">${IC.mas(17)}Nuevo programa</button></div>` : '<div class="hb-acc"></div>';
  const banda = `<section class="banda" aria-label="Cómo van los programas"><div class="banda-in">
  <div class="hb-nav"><nav class="hb-vistas" aria-label="Meses">${vistas}</nav>${acciones}</div>
  <div class="b1"><div>
    <div class="titulo"><h1 class="titulo-t bodoni">Programas de ${mes}</h1><div class="nav-p">${flecha('Mes anterior', IC.izq(20), r.anterior)}${flecha('Mes siguiente', IC.der(20), r.siguiente)}</div></div>
    <p data-nota-mes style="margin: 2px 0 0; max-width: 980px; font-size: 14.5px; line-height: 1.45; color: ${C.tenue};">${notaMes(r, o)}</p>
  </div></div>
  <div style="margin-top: 22px;">${cifrasH(cifras(r, o), false)}</div>
  ${calendarioH(r, o, false)}
</div></section>`;
  const tabs = pest.map(([k, t, n]) => `<a class="tab-a${k === o.pestana ? ' tab-on' : ''}" href="${ruta({ mes: r.mes, pestana: k })}" data-pestana="${k}"${k === o.pestana ? ' aria-current="true"' : ''}>${t}<span class="tab-n">${n}</span></a>`).join('');
  const chips = objetivos.length > 1 ? `<div class="tipos" role="group" aria-label="Para qué">${objetivos.map(([k, t, n]) => `<button class="tipo" type="button" data-objetivo="${k}" aria-pressed="${k === o.objetivo}"${k === o.objetivo ? ` style="background: ${C.tinta}; border-color: ${C.tinta}; color: ${C.hoja};"` : ''}><span class="tipo-n">${t}</span><span class="tipo-v tab"${k === o.objetivo ? ` style="color: ${C.tenue};"` : ''}>${n}</span></button>`).join('')}</div>` : '';
  const cab = `<div class="l-cab hb-f" aria-hidden="true"><div class="l-c" style="width: 112px">Cuándo</div><div class="l-c" style="flex: 1 1 auto; min-width: 0">Programa</div><div class="l-c" style="width: 176px">Meta</div><div class="l-c" style="width: 150px">Estado</div><div class="l-c" style="width: 28px"></div></div>`;
  const filasHtml = items.map(([g, n, xs, nom]) => `<h3 class="grupo">${esc(g)}<span class="grupo-n">${xs.length ? `${xs.length} ${xs.length === 1 ? nom[0] : nom[1]}` : ''}${n ? `${xs.length ? '. ' : ''}${esc(n)}` : ''}</span></h3>${xs.map((x) => filaC(x, o, selK === llave(x))).join('')}`).join('');
  const vacio = !items.some(([, , xs]) => xs.length) ? `<p style="padding: 28px 0; color: ${C.mut};">${nFiltros(o.filtro) ? 'Nada con estos filtros.' : `Nada en ${mes} todavía.`}</p>` : '';
  const sel = elementos(r, o).find((x) => llave(x) === selK) || null;
  const panel = `<aside class="hb-panel" aria-label="${sel ? esc(sel.titulo) : 'Programa'}"><nav class="hb-pt" aria-label="Qué muestra el panel"><a class="tab-a tab-on" href="#ficha" aria-current="true">${o.nuevo ? 'Programa nuevo' : o.editar ? 'Editar' : sel && (sel.clave || sel.estado === 'idea') ? 'Idea' : 'Programa'}</a></nav><div data-ficha>${
    o.nuevo ? formulario({ tipo: 'promocion', estado: 'activo', desde: r.mes < hoy.slice(0, 7) ? hoy : `${r.mes}-01` < hoy ? hoy : `${r.mes}-01`, hasta: finDeMes(r.mes), objetivos: [] }, o) : sel ? (o.editar ? formulario(sel, o) : tarjeta(sel, o)) : `<p style="color: ${C.mut}; padding: 8px 0;">Elige un programa o una idea de la lista.</p>`}</div></aside>`;
  return `${banda}
<main class="cuerpo" style="padding-bottom: 56px"><div class="dos" style="gap: 32px 36px">
  <section class="libro" aria-label="Programas">
    <div class="libro-c"><h2 class="h2 bodoni bodoni-t libro-t hb-tit">Programas e ideas</h2><nav class="tabs" aria-label="Estado">${tabs}</nav></div>
    ${semana ? semanaH(o.anio, o, false) : `${filtrosPc(r, o, total, n)}
    <div class="caja"><div class="lista" role="list" style="min-width: 760px">${cab}${filasHtml}${vacio}</div></div>`}
  </section>
  ${panel}
</div></main>`;
}
const siglaL = (x, o) => { const c = x.id && x.estado !== 'idea' && o.S ? o.S.get(x.id) : ''; return c ? `<span aria-hidden="true" style="display: inline-flex; align-items: center; justify-content: center; min-width: 24px; height: 20px; padding: 0 4px; margin-right: 8px; box-sizing: border-box; border-radius: 4px; background: #d8eef1; color: #0a5a64; font-size: 12px; font-weight: 700; letter-spacing: .02em; line-height: 1; vertical-align: 2px;">${c}</span>` : ''; };
function filaC(x, o, on) {
  const [d1, d2] = cuandoCorto(x), st = situacion(x, o.hoy);
  return `<div class="l-f hb-f${on ? ' hb-sel' : ''}" role="listitem" tabindex="0" data-llave="${llave(x)}"${on ? ' aria-current="true"' : ''} style="cursor: pointer;">
<div class="l-c" style="width: 112px"><div class="z-fecha cif tab" style="white-space: normal; overflow-wrap: anywhere;">${esc(d1)}</div>${d2 ? `<div class="c-s">${esc(d2)}</div>` : ''}</div>
<div class="l-c" style="flex: 1 1 auto; min-width: 0"><div class="c-n">${siglaL(x, o)}${esc(x.titulo)}</div>${x.gancho ? `<div class="c-s" style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; max-width: 560px;">${esc(x.gancho)}</div>` : ''}${x.con || (x.objetivos || []).length ? `<div style="display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px;">${x.con ? conTag(x.con, true) : ''}${etiquetas(x.objetivos, true)}</div>` : ''}</div>
<div class="l-c" style="width: 176px">${metaCorta(x, o.hoy, o.dinero)}</div>
<div class="l-c" style="width: 150px">${chip(st)}</div>
<div class="l-c" style="width: 28px"><div class="hb-ir${on ? ' hb-ir-on' : ''}">${IC.der(18)}</div></div>
</div>`;
}

// ---- the filter controls: a bar of menus on a computer, a button and a sheet on a phone ----
const MES_LARGO = (r) => nombreMes(r.mes);
function activosF(f, r) {
  const out = f.anio ? [['anio', '', 'Todo el año']] : [];
  for (const [k] of FILTROS) for (const v of f[k] || []) out.push([k, v, (opcionesF(k).find(([q]) => q === v) || [, v])[1]]);
  return out;
}
const chipF = ([k, v, t]) => `<button type="button" data-quitar-f="${k}:${esc(v)}" aria-label="Quitar ${esc(t)}" style="display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 8px 0 12px; border: 0; border-radius: 18px; background: ${C.tinta}; color: ${C.hoja}; font: 600 13.5px Archivo, system-ui, sans-serif; cursor: pointer;">${esc(t)}${svg('<path d="M7 7l10 10M17 7 7 17"/>', 15, 2.2)}</button>`;
/** "4 de 31 ideas" and the chips of what is on, each with its ×. */
function resumenF(r, o, n, total) {
  const xs = activosF(o.filtro || {}, r), nom = o.pestana === 'programados' ? ['programa', 'programas'] : o.pestana === 'ideas' ? ['idea', 'ideas'] : ['programa o idea', 'programas e ideas'];
  if (!xs.length && !(o.filtro || {}).orden) return '';
  return `<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px;"><span style="font-size: 13.5px; color: ${C.mut}; margin-right: 4px;">${num(n)}${xs.length ? ` de ${num(total)}` : ''} ${n === 1 ? nom[0] : nom[1]}${o.filtro && o.filtro.orden ? `, por ${esc((ORDENES.find(([k]) => k === o.filtro.orden) || ['', ''])[1].toLowerCase())}` : ''}</span>${xs.map(chipF).join('')}${xs.length ? `<button type="button" data-limpiar-f style="min-height: 36px; padding: 0 8px; border: 0; background: transparent; color: ${C.acento}; font: 650 13.5px Archivo, system-ui, sans-serif; cursor: pointer;">Limpiar</button>` : ''}</div>`;
}
function filtrosPc(r, o, total, n) {
  const f = o.filtro || {}, abierto = o.abiertoF || '', base = { ...o, filtro: { ...f, orden: '' } };
  const boton = (k, t, on) => `<summary aria-label="${esc(t)}" style="display: inline-flex; align-items: center; gap: 6px; min-height: 38px; padding: 0 12px; border-radius: 9px; border: 1px solid ${on ? C.tinta : '#c9c2b2'}; background: ${on ? C.tinta : C.hoja}; color: ${on ? C.hoja : C.tinta}; font: 600 14px Archivo, system-ui, sans-serif; cursor: pointer; white-space: nowrap; list-style: none;">${esc(t)}${svg('<path d="m6 9 6 6 6-6"/>', 15, 2)}</summary>`;
  const panel = (html, derecha) => `<div style="position: absolute; z-index: 30; top: calc(100% + 6px); ${derecha ? 'right: 0;' : 'left: 0;'} min-width: 260px; max-height: 380px; overflow: auto; padding: 6px; box-sizing: border-box; background: ${C.hoja}; border: 1px solid ${C.raya}; border-radius: 10px; box-shadow: 0 10px 28px rgba(28,26,24,.16);">${html}</div>`;
  const opcion = (tipo, attrs, on, t, n2) => `<label style="display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 0 10px; border-radius: 7px; font-size: 14.5px; color: ${C.tinta}; cursor: pointer;"><input type="${tipo}" ${attrs}${on ? ' checked' : ''} style="width: 17px; height: 17px; margin: 0; accent-color: ${C.acento};"><span style="flex: 1;">${esc(t)}</span>${n2 != null ? `<span class="tab" style="font-size: 12.5px; color: ${C.mut};">${n2}</span>` : ''}</label>`;
  const menus = FILTROS.map(([k, t]) => {
    const sel = f[k] || [], ops = opcionesF(k).map(([v, tv]) => [v, tv, elementos(r, { ...base, filtro: { ...f, [k]: [v] } }).length]).filter(([v, , c]) => c || sel.includes(v));
    const tt = sel.length === 1 ? `${t}: ${(opcionesF(k).find(([v]) => v === sel[0]) || [, sel[0]])[1]}` : sel.length ? `${t}: ${sel.length}` : t;
    return `<details data-filtro="${k}"${abierto === k ? ' open' : ''} style="position: relative;">${boton(k, tt, sel.length > 0)}${panel(ops.length ? ops.map(([v, tv, c]) => opcion('checkbox', `data-f="${k}" value="${esc(v)}"`, sel.includes(v), tv, c)).join('') : `<p style="margin: 0; padding: 10px; color: ${C.mut};">Nada de esto en la lista.</p>`)}</details>`;
  }).join('');
  const mes = `<details data-filtro="mes"${abierto === 'mes' ? ' open' : ''} style="position: relative;">${boton('mes', f.anio ? 'Todo el año' : `Mes: ${MES_LARGO(r)}`, true)}${panel(`${opcion('radio', 'name="fmes" data-fmes="mes"', !f.anio, `Este mes: ${MES_LARGO(r)}`)}${opcion('radio', 'name="fmes" data-fmes="anio"', !!f.anio, 'Todo el año, mes por mes')}<div style="border-top: 1px solid ${C.raya2}; margin: 6px 4px; padding-top: 6px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px;">${meses12(o.hoy).map((m) => `<button type="button" data-mes="${m}" style="min-height: 36px; border: 1px solid ${m === r.mes && !f.anio ? C.tinta : C.raya}; border-radius: 7px; background: ${C.hoja}; color: ${C.tinta}; font: 600 13px Archivo, system-ui, sans-serif; cursor: pointer;">${pestanaMes(m, o.hoy)}</button>`).join('')}</div>`)}</details>`;
  const orden = `<details data-filtro="orden"${abierto === 'orden' ? ' open' : ''} style="position: relative; margin-left: auto;">${boton('orden', `Ordenar: ${(ORDENES.find(([k]) => k === (f.orden || '')) || ORDENES[0])[1].toLowerCase()}`, false)}${panel(ORDENES.map(([k, t]) => opcion('radio', `name="forden" data-orden="${k}"`, (f.orden || '') === k, t)).join(''), true)}</details>`;
  return `<div data-filtros style="display: flex; flex-direction: column; gap: 10px; margin: 2px 0 12px;"><style>[data-filtros] summary::-webkit-details-marker { display: none; }</style>
    ${buscador('max-width: 420px;')}
    <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">${mes}${menus}${orden}</div>${resumenF(r, o, n, total)}</div>`;
}
// Search as you type (Eric, 20 Dec 2026, with 29 programs): names, descriptions and dates. app.js hides the rows that don't match.
const buscador = (ancho) => `<div style="position: relative; ${ancho}"><span aria-hidden="true" style="position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: ${C.mut}; display: flex;">${svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>', 18, 2)}</span>
  <input type="search" data-buscar-p aria-label="Buscar programas e ideas" placeholder="Buscar por nombre, fecha o tema" autocomplete="off" style="box-sizing: border-box; width: 100%; min-height: 44px; padding: 0 12px 0 38px; border: 1px solid #c9c2b3; border-radius: 9px; background: #fdfcf9; color: ${C.tinta}; font: inherit; font-size: 16px;"></div>`;
function filtrosTel(r, o, total, n) {
  const k = nFiltros(o.filtro);
  return `<div data-filtros style="display: flex; flex-direction: column; gap: 10px; padding: 14px 16px 4px;">
    ${buscador('')}
    <button type="button" data-abrir-filtros style="${btn(false, 'width: 100%;')}">${svg('<path d="M4 6h16M7 12h10M10 18h4"/>', 18, 2)}Filtrar y ordenar${k ? `<span class="tab" style="display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px; padding: 0 6px; box-sizing: border-box; border-radius: 11px; background: ${C.acento}; color: #ffffff; font-size: 13px;">${k}</span>` : ''}</button>
    ${resumenF(r, o, n, total)}</div>`;
}
/** The phone's sheet of filters. d: the filters being chosen (applied with its button). n: how many they leave. */
export function hojaFiltros(r, o, d, n) {
  const chipB = (attrs, on, t) => `<button type="button" ${attrs} aria-pressed="${on}" style="display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border-radius: 20px; border: 1px solid ${on ? C.tinta : '#c9c2b2'}; background: ${on ? C.tinta : C.hoja}; color: ${on ? C.hoja : C.tinta}; font: 600 14.5px Archivo, system-ui, sans-serif; cursor: pointer;">${esc(t)}</button>`;
  const sec = (t, html) => `<section style="padding: 16px 0; border-top: 1px solid ${C.raya};"><h3 style="margin: 0 0 10px; font-size: 15px; font-weight: 700;">${t}</h3><div style="display: flex; flex-wrap: wrap; gap: 8px;">${html}</div></section>`;
  const nom = o.pestana === 'programados' ? ['programa', 'programas'] : o.pestana === 'ideas' ? ['idea', 'ideas'] : ['resultado', 'resultados'];
  return `<div style="display: flex; flex-direction: column;">
    ${sec('Ordenar', ORDENES.map(([k, t]) => chipB(`data-fo="${k}"`, (d.orden || '') === k, t)).join(''))}
    ${sec('Mes', `${chipB('data-fm="mes"', !d.anio, `Este mes · ${MES_C[Number(r.mes.slice(5)) - 1]}`)}${chipB('data-fm="anio"', !!d.anio, 'Todo el año')}${meses12(o.hoy).filter((m) => m !== r.mes).map((m) => chipB(`data-mes="${m}"`, false, pestanaMes(m, o.hoy))).join('')}`)}
    ${FILTROS.map(([k, t]) => sec(t, opcionesF(k).map(([v, tv]) => chipB(`data-fc="${k}:${esc(v)}"`, (d[k] || []).includes(v), tv)).join(''))).join('')}
    <div style="position: sticky; bottom: 0; padding: 12px 0 calc(12px + env(safe-area-inset-bottom)); background: ${C.fondo}; border-top: 1px solid ${C.raya};"><button type="button" data-aplicar-f style="${btn(true, 'width: 100%;')}">Mostrar ${num(n)} ${n === 1 ? nom[0] : nom[1]}</button></div>
  </div>`;
}

// ---- this week (V10): the launch steps due in the next seven days, across every program, and those overdue ----
/** The steps of the programs that run or are about to, not done, due by a week from today. A: /api/programas/anio. */
export function pendientes(A, hoy) {
  const fin = masD(hoy, 6), out = [];
  // once a program has started, the steps to prepare it that were left undone are no longer this week's work
  for (const x of (A && A.programas) || []) if (['activo', 'pausado'].includes(x.estado)) for (const s of x.plan || []) if (!s.hecho && s.fecha <= fin && !(s.antes >= 0 && s.fecha < hoy && x.planRef && x.planRef <= hoy)) out.push({ x, s });
  return out.sort((a, b) => a.s.fecha.localeCompare(b.s.fecha) || b.s.antes - a.s.antes);
}
function semanaH(A, o, tel) {
  if (!A) return `<p style="padding: 24px ${tel ? 16 : 0}px; color: ${C.mut};">Cargando los planes…</p>`;
  const xs = pendientes(A, o.hoy), pad = tel ? '0 16px' : '0';
  if (!xs.length) return `<p style="padding: 24px ${tel ? 16 : 0}px; color: ${C.mut}; line-height: 1.5;">Nada que toque esta semana en los planes de lanzamiento. Cuando programes una idea, su plan sale aquí paso por paso.</p>`;
  const dia = (f) => (f < o.hoy ? 'Atrasado' : f === o.hoy ? `Hoy, ${DIAS_C[dow(f)]} ${Number(f.slice(8))}` : `${DIAS_C[dow(f)]} ${Number(f.slice(8))}`);
  const fila = ({ x, s }) => `<div role="listitem" style="display: flex; gap: 12px; align-items: flex-start; padding: 14px ${tel ? 16 : 4}px; border-bottom: 1px solid ${C.raya};">
    ${o.puede ? `<input type="checkbox" data-paso="${esc(s.id)}" data-programa="${x.id}" aria-label="Hecho: ${esc(s.que)}" style="flex: none; width: 22px; height: 22px; margin: 1px 0 0; accent-color: ${C.acento};">` : ''}
    <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px;"><span style="font-size: 14px;"><b style="font-weight: 650; color: ${s.fecha < o.hoy ? C.rojo : s.fecha === o.hoy ? C.ambar : C.tinta};">${esc(s.fecha < o.hoy ? `Atrasado: ${DIAS_C[dow(s.fecha)]} ${Number(s.fecha.slice(8))} ${MES_C[Number(s.fecha.slice(5, 7)) - 1]}` : dia(s.fecha))}</b>${s.quien ? ` <span style="color: ${C.mut};">${esc(s.quien)}</span>` : ''}</span>
      <a href="#" data-llave="${llave(x)}" style="font-size: 16px; font-weight: 650; color: ${C.tinta};">${esc(x.titulo)}</a><span style="font-size: 15px; line-height: 1.45; color: ${C.tinta2};">${esc(s.que)}</span></div></div>`;
  return `<div style="padding: ${pad};"><p style="margin: 12px 0 4px; font-size: 14px; line-height: 1.45; color: ${C.mut};">Lo que piden los planes de lanzamiento de los programas, por fecha. ${o.puede ? 'Márcalo al hacerlo; toca el programa para ver su plan.' : ''}</p></div><div role="list">${xs.map(fila).join('')}</div>`;
}

// ---- the phone ----
function paginaTel(r, o, { mes, pest, objetivos, items, semana, total, n }) {
  const { hoy, puede, ruta } = o;
  const banda = `<section class="m-banda" aria-label="Cómo van los programas">
  ${mesesTel(r, o)}
  <div>
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">Programas de ${mes}</h1><div style="display: flex; margin-right: -11px;"><button class="m-titulo-b" style="margin: 0;" type="button" aria-label="Mes anterior" data-mes="${r.anterior}">${IC.izq(22)}</button><button class="m-titulo-b" style="margin: 0;" type="button" aria-label="Mes siguiente" data-mes="${r.siguiente}">${IC.der(22)}</button></div></div>
    <p data-nota-mes style="margin: 2px 0 0; font-size: 14px; line-height: 1.45; color: ${C.tenue};">${notaMes(r, o)}</p>
  </div>
  ${cifrasH(cifras(r, o), true)}
  ${calendarioH(r, o, true)}
</section>`;
  const tabs = `<nav aria-label="Estado" style="display: flex; gap: 15px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid ${C.raya}; padding: 2px 16px 0;">${pest.map(([k, t, n]) => `<a href="${ruta({ mes: r.mes, pestana: k })}" data-pestana="${k}"${k === o.pestana ? ' aria-current="true"' : ''} style="display: inline-flex; gap: 6px; min-height: 46px; align-items: center; font-size: 15px; font-weight: 600; white-space: nowrap; color: ${k === o.pestana ? C.tinta : C.mut}; ${k === o.pestana ? `box-shadow: inset 0 -3px 0 ${C.acento};` : ''}">${t}<span style="font-variant-numeric: tabular-nums; font-size: 13px; font-weight: 650;">${n}</span></a>`).join('')}</nav>`;
  const filtro = semana ? '' : filtrosTel(r, o, total, n);
  const lista = items.map(([g, n, xs]) => `<h3 style="padding: 22px 16px 6px; font-size: 15px; font-weight: 700; border-bottom: 1px solid ${C.raya};">${esc(g)}${n ? `<span style="display: block; font-size: 13.5px; font-weight: 400; color: ${C.mut}; margin-top: 2px;">${esc(n)}</span>` : ''}</h3>${xs.map((x) => filaT(x, o)).join('')}`).join('');
  const nuevo = puede ? `<div style="display: flex; flex-direction: column; gap: 8px; padding: 18px 16px 8px;"><button type="button" data-proponer${r.mes < hoy.slice(0, 7) ? ' disabled' : ''} style="${btn(true)}">${IC.chispa(18)}Proponer con Claude</button><button type="button" data-nuevo style="${btn(false)}">${IC.mas(18)}Nuevo programa</button></div>` : '';
  return `${banda}
<main><section aria-label="Programas" style="background: ${C.fondo}; border-top: 1px solid ${C.raya}; padding-bottom: 24px;">
  <div style="padding: 18px 16px 0"><h2 style="font-family: 'Bodoni Moda', 'Bodoni 72', Didot, serif; font-weight: 500; font-variation-settings: 'opsz' 28; letter-spacing: -0.005em; font-size: 24px; line-height: 1.15;">Programas e ideas</h2></div>
  ${tabs}${filtro}
  ${semana ? semanaH(o.anio, o, true) : `<div role="list">${lista || `<p style="padding: 24px 16px; color: ${C.mut};">${nFiltros(o.filtro) ? 'Nada con estos filtros.' : `Nada en ${mes} todavía.`}</p>`}</div>`}
  ${nuevo}
</section></main>`;
}
function filaT(x, o) {
  const [d1, d2] = cuandoCorto(x), st = situacion(x, o.hoy), r = ritmo(x, o.hoy), e = x.estimado || {};
  const meta = e.siembra ? 'Trae reservaciones en los meses que siguen' : x.clave || x.estado === 'idea' ? `Estimado: ${num(e.personas || 0)} ${e.unidad || 'personas'}${o.dinero && e.pesos ? `, ${miles(e.pesos)}` : ''}` : r ? `${num(x.logrado)} de ${num(x.metaPersonas)} personas` : x.metaPersonas ? `Meta: ${num(x.metaPersonas)} personas` : (numero(x, o.dinero) || [])[0] ? `${numero(x, o.dinero)[0]} ${numero(x, o.dinero)[1]}` : 'Sin meta';
  return `<a href="#" role="listitem" data-llave="${llave(x)}" style="display: flex; flex-direction: column; gap: 6px; padding: 14px 16px 15px; border-bottom: 1px solid ${C.raya}; color: ${C.tinta};">
  <span style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><span style="font-size: 13.5px; color: ${C.mut};"><b class="cif tab" style="font-size: 15px; color: ${C.tinta};">${esc(d1)}</b>${d2 ? ` ${esc(d2)}` : ''}</span>${chip(st)}</span>
  <span style="font-size: 17px; font-weight: 650; line-height: 1.3;">${siglaL(x, o)}${esc(x.titulo)}</span>
  ${x.gancho ? `<span style="font-size: 14.5px; line-height: 1.4; color: ${C.tinta2};">${esc(x.gancho)}</span>` : ''}
  ${x.con ? `<span style="display: flex;">${conTag(x.con)}</span>` : ''}
  <span style="font-size: 14px; font-weight: 600; color: ${r && r.atras ? C.ambar : C.tinta2};">${esc(meta)}</span>
  ${r ? `<span style="display: block; max-width: 220px;">${barra(r.hecho, r.atras ? C.ambar : C.verde)}</span>` : ''}
</a>`;
}
const btn = (fuerte, extra = '') => `display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 0 14px; border-radius: 9px; font: 650 15px Archivo, system-ui, sans-serif; white-space: nowrap; ${fuerte ? `background: ${C.acento}; border: 1px solid ${C.acento}; color: #ffffff;` : `background: ${C.fondo}; border: 1px solid #c9c2b2; color: ${C.tinta};`} ${extra}`;

// ---- the card ----
const titulo = (t) => `<div style="font-size: 13px; font-weight: 650; color: ${C.mut}; margin-bottom: 4px;">${t}</div>`;
const TEXTO_N = { brief: 'Para marketing', imagen: 'Imagen con IA', cocina: 'Para cocina' };
// Lechuza (src/lechuza.js): the image text is the team's notes, this line, then the prompt; Copiar takes only the prompt
// (the headline must never reach ChatGPT, it would draw it) and the photo to attach opens from its own button
export const PEGAR = '—— Pegar en ChatGPT ——';
export const paraPegar = (t) => { const s = String(t || ''), i = s.indexOf(PEGAR); return i < 0 ? s : s.slice(i + PEGAR.length).trim(); };
const fotoLechuza = (t) => (/^Adjuntar en ChatGPT:.*?(https:\/\/hola\.dosbuhos\.com\/\S+)/m.exec(String(t || '')) || [])[1] || '';
const TEXTO_A = { brief: 'El brief para marketing: qué es, para quién, cómo difundirlo y los textos.', imagen: 'En Lechuza: la foto real que hay que adjuntar, el prompt para ChatGPT zona por zona y el titular para Canva. O el flyer completo, hecho aquí.',
  cocina: 'El brief creativo para Lalo: la idea del menú con sus vinos, el precio, la fecha y lo que queda para la comida.' };
// a program's own dates (the Círculo's gatherings, from Michael's newsletters): the day, or the month while it is not set
const hora12 = (h) => { if (!h) return ''; const [a, m] = h.split(':').map(Number); return `${a % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${a < 12 ? 'am' : 'pm'}`; };
const cuandoSesion = (s) => (s.fecha ? `${mayus(fl(s.fecha))}${s.hora ? `, ${hora12(s.hora)}` : ''}` : `${mayus(nombreMes(s.mes))}${s.mes.slice(0, 4) !== String(new Date().getFullYear()) ? ` de ${s.mes.slice(0, 4)}` : ''}, fecha por definir`);
function sesionesH(x, o) {
  const ss = x.fechas || []; if (!ss.length) return '';
  return `<div>${titulo(`Fechas (${ss.length})`)}<ul style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column;">${ss.map((s) => { const paso = (s.fecha || `${s.mes}-31`) < o.hoy;
    return `<li style="display: flex; flex-direction: column; gap: 1px; padding: 8px 0; border-top: 1px solid ${C.raya};${paso ? ` color: ${C.mut};` : ''}"><span style="font-size: 15px; font-weight: 650;${paso ? '' : ` color: ${C.tinta};`}">${esc(s.que)}</span><span style="font-size: 13.5px;">${esc(cuandoSesion(s))}${paso ? '. Ya pasó' : ''}</span></li>`; }).join('')}</ul></div>`;
}
const aviso = (col, fondo, html) => `<div style="padding: 11px 13px; border-radius: 10px; background: ${fondo}; display: flex; gap: 10px; color: ${C.tinta};"><span style="flex: none; color: ${col}; padding-top: 1px;">${IC.alerta(18)}</span><p style="margin: 0; line-height: 1.45;">${html}</p></div>`;
const dato = (e, v) => `<div style="display: flex; flex-direction: column; gap: 1px; padding: 9px 0; border-top: 1px solid ${C.raya2};"><span style="font-size: 13px; color: ${C.mut};">${e}</span><span style="font-size: 15px; line-height: 1.4;">${v}</span></div>`;
// ---- what it needs, its launch plan and its assets (V10; Eric: "make sure that it's collapsible so that card doesn't
// get massive"): the plan and the assets fold, showing how far along they are and what comes next ----
const PUNTOS = { facil: 1, medio: 2, trabajo: 3 };
function necesitaH(x) {
  const rs = x.recursos || [], e = x.esfuerzo;
  if (!rs.length && !e) return '';
  const pts = e ? `<span aria-label="Esfuerzo: ${ESFUERZO[e]}" style="display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 650; color: ${e === 'trabajo' ? C.ambar : C.tinta2};"><span aria-hidden="true" style="display: inline-flex; gap: 3px;">${[1, 2, 3].map((i) => `<span style="width: 8px; height: 8px; border-radius: 50%; background: ${i <= PUNTOS[e] ? (e === 'trabajo' ? C.ambar : C.tinta2) : C.raya};"></span>`).join('')}</span>${ESFUERZO[e]}</span>` : '';
  return `<div style="display: flex; flex-direction: column; gap: 7px;"><div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">${titulo('Qué necesita').replace('margin-bottom: 4px;', 'margin: 0;')}${pts}</div>
    ${rs.length ? `<div style="display: flex; flex-wrap: wrap; gap: 6px;">${rs.map((q) => `<span style="display: inline-flex; align-items: center; min-height: 26px; padding: 2px 9px; border-radius: 6px; font-size: 13px; line-height: 1.3; font-weight: 600; color: ${q.t === 'sommelier' ? C.acento : C.tinta2}; background: ${q.t === 'sommelier' ? C.acentoF : '#ebe7dd'};">${esc(q.t === 'otro' ? q.d : `${RECURSOS[q.t].replace(/ \(Ángel\)$/, '')}${q.d ? `: ${q.d}` : ''}`)}</span>`).join('')}</div>` : ''}</div>`;
}
const diaPlan = (f) => `${DIAS_C[dow(f)]} ${Number(f.slice(8))} ${MES_C[Number(f.slice(5, 7)) - 1]}`;
/** The line on top of the plan: what comes next, or that it is late. */
function planAviso(x, o) {
  const ps = x.plan || [], fal = ps.filter((s) => !s.hecho), tarde = fal.filter((s) => s.fecha < o.hoy), sig = fal.find((s) => s.fecha >= o.hoy);
  if (!ps.length || !fal.length) return '';
  const ini = ps.find((s) => s.antes === 0), iniT = ini ? `Para empezar el ${diaPlan(ini.fecha)}` : '';
  if (tarde.length) return aviso(C.ambar, C.ambarF, `<b>Va tarde: ${tarde.length} ${tarde.length === 1 ? 'paso atrasado' : 'pasos atrasados'}</b>, el primero del ${esc(diaPlan(tarde[0].fecha))} (${esc(tarde[0].que.replace(/\.$/, ''))}).${sig ? ` Luego: ${esc(diaPlan(sig.fecha))}.` : ''}`);
  return sig ? `<p style="margin: 0; padding: 10px 12px; border-radius: 10px; background: ${C.ambarF}; font-size: 14px; line-height: 1.45; color: ${C.tinta};">${iniT ? `${iniT}, ` : ''}lo siguiente es el <b>${esc(diaPlan(sig.fecha))}</b>: ${esc(sig.que)}</p>` : '';
}
function planH(x, o) {
  const ps = x.plan || []; if (!ps.length) return '';
  const hechos = ps.filter((s) => s.hecho).length, marca = o.puede && x.id && !['terminado', 'descartado'].includes(x.estado), abierto = (o.abiertos || []).includes('plan');
  const fila = (s) => `<li style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-top: 1px solid ${C.raya2};">
    ${marca ? `<input type="checkbox" data-paso="${esc(s.id)}" data-programa="${x.id}"${s.hecho ? ' checked' : ''} aria-label="Hecho: ${esc(s.que)}" style="flex: none; width: 20px; height: 20px; margin: 1px 0 0; accent-color: ${C.verde};">` : `<span aria-hidden="true" style="flex: none; width: 8px; height: 8px; margin: 6px 6px 0; border-radius: 50%; background: ${C.acento};"></span>`}
    <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px;"><span style="font-size: 13px; color: ${C.mut};"><b class="tab" style="font-weight: 650; color: ${!s.hecho && s.fecha < o.hoy ? C.rojo : C.tinta};">${esc(diaPlan(s.fecha))}</b>${s.fecha === o.hoy ? ` <span style="padding: 1px 6px; border-radius: 4px; background: ${C.ambarF}; color: ${C.ambar}; font-weight: 650;">Hoy</span>` : ''}${s.quien ? ` · ${esc(s.quien)}` : ''}${s.hecho && s.por ? ` · hecho por ${esc(s.por)}` : ''}</span>
      <span style="font-size: 14.5px; line-height: 1.45; color: ${s.hecho ? C.mut : C.tinta};${s.hecho ? ' text-decoration: line-through;' : ''}">${esc(s.que)}</span></span></li>`;
  return `<details data-plegable="plan"${abierto ? ' open' : ''} style="border: 1px solid ${C.raya}; border-radius: 10px; background: ${C.hoja};">
    <summary style="display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 48px; padding: 4px 14px; cursor: pointer; list-style: none;"><span style="display: flex; flex-direction: column;"><span style="font-size: 15px; font-weight: 700;">Plan de lanzamiento</span><span style="font-size: 13px; color: ${C.mut};">${hechos} de ${ps.length} hechos${x.planSugerido ? (x.clave || !x.id ? ', sugerido' : ', sugerido: se guarda al marcar o editar') : ''}</span></span><span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 650; color: ${C.acento};">${abierto ? 'Plegar' : 'Ver los pasos'}${svg(abierto ? '<path d="m6 15 6-6 6 6"/>' : '<path d="m6 9 6 6 6-6"/>', 16, 2)}</span></summary>
    <ol style="list-style: none; margin: 0; padding: 0 14px 4px;">${ps.map(fila).join('')}</ol></details>`;
}
function assetsH(x, o) {
  const as = x.assets || []; if (!as.length) return '';
  const escritos = as.filter((a) => a.texto).length, listos = as.filter((a) => a.hecho).length, abierto = (o.abiertos || []).includes('assets'), vivo = o.puede && x.id;
  const fila = (a) => `<li style="padding: 10px 0; border-top: 1px solid ${C.raya2};"><div style="display: flex; align-items: center; gap: 10px;">
      ${vivo ? `<input type="checkbox" data-asset-hecho="${esc(a.id)}" data-programa="${x.id}"${a.hecho ? ' checked' : ''} aria-label="Listo: ${esc(a.que)}" style="flex: none; width: 20px; height: 20px; margin: 0; accent-color: ${C.verde};">` : ''}
      <span style="flex: 1; min-width: 0; display: flex; flex-direction: column;"><span style="font-size: 14.5px; font-weight: 600;${a.hecho ? ` color: ${C.mut}; text-decoration: line-through;` : ''}">${esc(a.que)}</span><span style="font-size: 13px; color: ${C.mut};">${esc(a.donde)}</span></span></div>
      ${vivo ? `<button type="button" data-accion="escribir-asset" data-asset="${esc(a.id)}" style="${btn(false, 'margin: 8px 0 0 30px; min-height: 38px; padding: 0 10px; font-size: 13.5px;')}">${IC.chispa(15)}${a.texto ? 'Otra versión' : 'Escribir con Claude'}</button>` : ''}
    ${a.texto ? `<details style="margin-top: 8px;"><summary style="display: inline-flex; align-items: center; gap: 6px; min-height: 36px; font-size: 13.5px; font-weight: 650; color: ${C.verde}; cursor: pointer; list-style: none;">${svg('<path d="m5 12 5 5L20 7"/>', 15, 2.2)}Escrito: ver el texto</summary><div data-texto-asset="${esc(a.id)}" style="margin-top: 6px; max-height: 260px; overflow: auto; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 9px; white-space: pre-wrap; line-height: 1.5; font-size: 14px;">${esc(a.texto)}</div><button type="button" data-accion="copiar-asset" data-asset="${esc(a.id)}" style="${btn(false, 'margin-top: 8px; min-height: 38px; font-size: 13.5px;')}">${IC.copiar(15)}Copiar</button></details>` : ''}</li>`;
  return `<details data-plegable="assets"${abierto ? ' open' : ''} style="border: 1px solid ${C.raya}; border-radius: 10px; background: ${C.hoja};">
    <summary style="display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 48px; padding: 4px 14px; cursor: pointer; list-style: none;"><span style="display: flex; flex-direction: column;"><span style="font-size: 15px; font-weight: 700;">Assets y dónde se publican</span><span style="font-size: 13px; color: ${C.mut};">${as.length} piezas: ${escritos} ${escritos === 1 ? 'escrita' : 'escritas'}, ${listos} ${listos === 1 ? 'lista' : 'listas'}</span></span><span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 650; color: ${C.acento};">${abierto ? 'Plegar' : 'Ver las piezas'}${svg(abierto ? '<path d="m6 15 6-6 6 6"/>' : '<path d="m6 9 6 6 6-6"/>', 16, 2)}</span></summary>
    <ul style="list-style: none; margin: 0; padding: 0 14px 4px;">${as.map(fila).join('')}</ul></details>`;
}
/** What to set up so it can be counted: its product in Parrot, its experience in OpenTable, and what Pulso counts. */
function configurarH(x) {
  const ls = [x.producto ? ['Parrot', `un producto «${x.producto}»${x.precio ? ` a ${pesos(x.precio)}` : ''}${x.descuento ? `, o el descuento de ${x.descuento}%` : ''}${x.codigo ? ` con el código ${x.codigo}` : ''}.`] : x.descuento ? ['Parrot', `el descuento de ${x.descuento}%${x.codigo ? ` con el código ${x.codigo}` : ''}.`] : ['Parrot', 'falta un producto propio: sin él no se puede contar.'],
    x.precio && !x.descuento ? ['OpenTable', `una experiencia «${x.titulo}»${(x.dias || []).length ? `, ${y(x.dias.map((d) => DIAS[d]))}` : ''}${x.horaDesde ? ` a las ${x.horaDesde}` : ''}, con prepago.`] : null,
    (x.difusion || []).some((p) => /klaviyo|correo/i.test(p)) ? ['Klaviyo', 'el segmento y el correo, desde los assets.'] : null,
    x.medir ? ['Pulso lo cuenta', x.medir] : null].filter(Boolean);
  return `<div>${titulo('Configurar para poder medirlo')}<div style="display: flex; flex-direction: column; gap: 5px;">${ls.map(([k, t]) => `<p style="margin: 0; font-size: 14.5px; line-height: 1.45;"><b style="font-weight: 650;">${esc(k)}:</b> ${esc(t)}</p>`).join('')}</div></div>`;
}

export function tarjeta(x, o) {
  const { dinero, puede, hoy } = o, st = situacion(x, hoy), r = ritmo(x, hoy), n = numero(x, dinero), e = x.estimado || null, sug = !!x.clave, idea = sug || x.estado === 'idea';
  const tipo = sug ? 'Experiencia sugerida' : x.estado === 'idea' ? (/^claude:/.test(x.origen || '') ? 'Idea de Claude' : 'Idea del equipo') : x.tipo === 'continuo' ? 'Corre cada semana' : 'Con fechas';
  let meta = '';
  if (!idea && x.metaPersonas && r) meta = `<div>${titulo(x.tipo === 'continuo' ? 'Meta del mes' : 'Meta')}<div style="display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;"><span class="cif tab" style="font-size: 30px; font-weight: 700; line-height: 1.05;">${num(x.logrado)}</span><span style="color: ${C.tinta2};">de ${num(x.metaPersonas)} personas</span></div><div style="margin: 8px 0 6px;">${barra(r.hecho, r.atras ? C.ambar : C.verde, 8)}</div><div style="font-size: 13.5px; color: ${r.atras ? C.ambar : C.mut}; font-weight: ${r.atras ? 650 : 400};">${r.falta ? `Faltan ${num(r.falta)} ${r.quedan > 0 ? `en ${r.quedan} ${r.quedan === 1 ? 'día' : 'días'}` : ''}` : 'Meta cumplida'}${r.atras ? ': va atrás de su ritmo.' : '.'}</div></div>`;
  else if (!idea && x.metaPersonas) meta = `<div>${titulo('Meta')}<div style="display: flex; align-items: baseline; gap: 8px;"><span class="cif tab" style="font-size: 30px; font-weight: 700; line-height: 1.05;">${num(x.metaPersonas)}</span><span style="color: ${C.tinta2};">personas</span></div></div>${x.producto || x.empieza ? '' : aviso(C.ambar, C.ambarF, `Para contar cuántas vienen, denle un producto propio en Parrot y escriban aquí sus palabras (por ejemplo «${esc(x.titulo.toLowerCase().split(' ').slice(0, 2).join(' '))}»).`)}`;
  else if (!idea && !x.descuento && !(e && e.siembra)) meta = aviso(C.ambar, C.ambarF, `<b>Sin meta todavía.</b> ${e ? `El estimado es ${num(e.personas)} personas; ponla` : 'Ponla'} en Editar para saber si va bien.`);
  const est = e && e.siembra ? `<div style="display: flex; flex-direction: column; gap: 2px;">${titulo('Lo que puede traer')}<span style="font-size: 15.5px; line-height: 1.45;">${esc(e.razon || '')}.</span></div>`
    : e ? `<div style="display: flex; flex-direction: column; gap: 2px;">${titulo(idea ? 'Lo que puede traer' : 'Estimado al programarlo')}<span><b class="cif tab" style="font-size: ${idea ? 24 : 17}px;">${num(e.personas)}</b> ${esc(e.unidad || 'personas')}${dinero && e.pesos ? ` · <b class="cif tab" style="font-size: ${idea ? 24 : 17}px;">${miles(e.pesos)}</b>` : ''}</span><span style="font-size: 13.5px; color: ${C.mut};">${esc(e.razon || '')}.</span></div>` : '';
  const dineroH = [x.precio != null && x.precio !== '' ? dato('Precio por persona', x.precio ? `${pesos(x.precio)} con IVA` : 'Sin costo') : '', dinero && x.presupuesto != null ? dato('Presupuesto del mes', pesos(x.presupuesto)) : '', dinero && x.metaPesos ? dato('Meta de venta', pesos(x.metaPesos)) : ''].join('');
  const dsc = x.numeros && x.numeros.descuento;
  const efectivoH = x.soloEfectivo && dsc && dsc.conTarjeta > 0 ? aviso(C.rojo, C.rojoF, `<b>${num(dsc.conTarjeta)} de ${num(dsc.cuentas)} ${dsc.cuentas === 1 ? 'cuenta' : 'cuentas'} con el ${dsc.pct}% se ${dsc.conTarjeta === 1 ? 'pagó' : 'pagaron'} con tarjeta.</b> Este descuento es solo en efectivo${dinero && dsc.regaladoTarjeta ? `: en esas se regalaron ${miles(dsc.regaladoTarjeta)} y además se pagó la comisión` : ''}. Recuérdenlo a los meseros.`)
    : x.soloEfectivo ? `<p style="margin: 0; font-size: 14px; color: ${C.tinta2};"><b>Solo en efectivo.</b> ${dsc && dsc.cuentas ? 'Ninguna cuenta con este descuento se pagó con tarjeta.' : ''}</p>` : '';
  const numeroH = n ? `<div style="padding: 12px 14px; border-radius: 10px; background: #efece3;"><div style="display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;"><span class="cif tab" style="font-size: 24px; font-weight: 700;">${esc(n[0])}</span><span style="color: ${C.tinta2};">${esc(n[1])}</span></div>${n[2] ? `<div style="font-size: 13.5px; margin-top: 3px; color: ${n[3]}; font-weight: ${n[3] === C.mut ? 400 : 650};">${esc(n[2])}</div>` : ''}</div>` : '';
  // marketing's brief, the image prompt and, for a meal, the kitchen's brief: on an idea too, before it is programmed
  // (Eric, 18 Dec 2026: "they should be there by default so you can play around with the design from the start")
  const textos = x.id || sug ? ['brief', 'imagen', ...(x.culinario ? ['cocina'] : [])].map((k) => { const t = x[k] || '', nom = TEXTO_N[k];
    return `<div style="display: flex; flex-direction: column; gap: 7px;">${titulo(nom)}${t ? `<div data-texto="${k}" style="max-height: 220px; overflow: auto; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 9px; white-space: pre-wrap; line-height: 1.5; font-size: 14.5px;">${esc(t)}</div>` : `<p style="margin: 0; color: ${C.mut}; font-size: 14px;">${TEXTO_A[k]}</p>`}
    ${puede || t ? `<div style="display: flex; gap: 8px;">${puede ? `<button type="button" data-accion="escribir" data-que="${k}" style="${btn(false, 'flex: 1 1 0; min-width: 0; min-height: 38px; font-size: 14px;')}">${IC.chispa(16)}${t ? 'Otra versión' : 'Escribir con Claude'}</button>` : ''}${t ? `<button type="button" data-accion="copiar" data-que="${k}" style="${btn(false, 'flex: 1 1 0; min-width: 0; min-height: 38px; font-size: 14px;')}">${IC.copiar(16)}${k === 'imagen' && t.includes(PEGAR) ? 'Copiar prompt' : 'Copiar'}</button>` : ''}</div>` : ''}${k === 'imagen' && fotoLechuza(t) ? `<a href="${esc(fotoLechuza(t))}" target="_blank" rel="noopener" style="${btn(false, 'width: 100%; min-height: 38px; font-size: 14px; text-decoration: none;')}">Abrir la foto para adjuntar</a>` : ''}${k === 'imagen' && puede ? `<div data-flyers style="display: flex; flex-direction: column;"><button type="button" data-accion="flyer" style="${btn(false, `width: 100%; border-color: ${C.acento}; color: ${C.acento};`)}">${IC.chispa(16)}${x.flyer === 'haciendo' ? 'El flyer se está haciendo…' : x.flyer ? 'Abrir el flyer' : 'Hacer el flyer'}</button></div>` : ''}</div>`; }).join('') : '';
  const acc = !puede ? '' : sug || x.estado === 'idea' ? [['programar', 'Programar', true], ...(x.estado === 'idea' ? [['editar', 'Editar']] : []), ['descartar', 'Descartar']]
    : x.estado === 'activo' ? [['editar', 'Editar', true], ['pausar', 'Pausar'], ['terminar', 'Terminar']] : x.estado === 'pausado' ? [['reanudar', 'Reanudar', true], ['editar', 'Editar'], ['terminar', 'Terminar']]
      : [['editar', 'Editar'], ['descartar', 'Quitar de la lista']];
  const accH = acc.length ? `<div data-acciones style="display: flex; gap: 8px; flex-wrap: wrap; padding-top: 4px;">${acc.map(([k, t, f]) => `<button type="button" data-accion="${k}" style="${btn(!!f, 'flex: 1 1 0; min-width: 0;')}">${t}</button>`).join('')}</div>` : '';
  return `<div style="display: flex; flex-direction: column; gap: 16px; overflow-wrap: break-word;">
  <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;">${chip(st)}<span style="font-size: 13px; color: ${C.mut};">${tipo}</span></div>
  <h2 style="font-family: 'Bodoni Moda', 'Bodoni 72', Didot, serif; font-weight: 500; font-variation-settings: 'opsz' 28; letter-spacing: -0.005em; font-size: 30px; line-height: 1.08; margin: -4px 0 0;">${esc(x.titulo)}</h2>
  ${x.gancho ? `<p style="margin: -4px 0 0; font-family: 'Bodoni Moda', 'Bodoni 72', Didot, serif; font-weight: 500; font-variation-settings: 'opsz' 18; font-size: 19px; line-height: 1.35; color: ${C.tinta2};">${esc(x.gancho)}</p>` : ''}
  ${x.con || (x.objetivos || []).length ? `<div style="display: flex; flex-wrap: wrap; gap: 6px;">${x.con ? conTag(x.con) : ''}${etiquetas(x.objetivos)}</div>` : ''}
  ${necesitaH(x)}
  ${accH}
  ${(x.avisos || []).map((a) => aviso(C.ambar, C.ambarF, esc(a.texto))).join('')}
  ${efectivoH}${meta}${est}${numeroH}${comprasH(x, o)}${enHorario(x, o)}${equilibrioH(x, o)}
  ${x.idea ? `<div>${titulo('La experiencia')}<p style="margin: 0; font-size: 15.5px; line-height: 1.5;">${esc(x.idea)}</p></div>` : ''}
  ${sesionesH(x, o)}${planAviso(x, o)}${planH(x, o)}${assetsH(x, o)}
  ${plan(x)}
  <div>${dato('Cuándo', esc(fechas(x) || '–'))}${x.lanzar ? dato('Empezar a más tardar', esc(`${mayus(fl(x.lanzar))}${o.hoy >= x.lanzar ? '. Ya pasó: empieza hoy.' : ''}`)) : ''}${(x.dias || []).length > 1 ? dato('Días', esc(mayus(y(x.dias.map((d) => DIAS[d]))))) : ''}${x.horaDesde ? dato('Horario', esc(mayus(horario(x)))) : ''}${x.descuento ? dato('Descuento', `${x.descuento}%`) : ''}${x.regalo ? dato('Regala por persona', pesos(x.regalo)) : ''}${x.costo != null && x.costo !== '' ? dato('Costo de servir a una persona', pesos(x.costo)) : ''}${x.codigo ? dato('Código en Parrot', `<b class="tab">${esc(x.codigo)}</b>`) : ''}${x.anticipacionMin ? dato('Premio por reservar con tiempo', esc(`A quien reserva con ${x.anticipacionMin} días o más. Pulso lo marca en su reservación.`)) : ''}${!sug && x.formato ? dato('Formato', esc(x.formato)) : ''}${x.responsable ? dato('Responsable', esc(x.responsable)) : ''}${dineroH}</div>
  ${configurarH(x)}${textos}
  ${!idea && x.por ? `<p style="margin: 0; font-size: 13px; color: ${C.mut};">Último cambio: ${esc(x.por)}.</p>` : ''}
</div>`;
}

// ---- what its guests spent (Eric, 20 Dec 2026: total purchases per program, wine included, and each card's last four
// digits): the checks that rang it, everything on them, and the same day's checks paid with the same card. Owners only.
function comprasH(x, o) {
  const c = x.numeros && x.numeros.compras; if (!o.dinero || !c || x.clave || x.estado === 'idea') return '';
  if (!c.cuentas) return `<div>${titulo('Lo que compraron')}<p style="margin: 0; color: ${C.mut}; font-size: 14.5px;">Ninguna cuenta de Parrot tiene ${esc(x.producto || 'el programa')} en estas fechas.</p></div>`;
  const fila = (e, v, nota = '') => `<div style="display: flex; justify-content: space-between; gap: 10px; padding: 7px 0; border-top: 1px solid ${C.raya2}; font-size: 14.5px;"><span>${e}${nota ? `<span style="display: block; font-size: 13px; color: ${C.mut};">${nota}</span>` : ''}</span><b class="tab" style="font-weight: 650; white-space: nowrap;">${pesos(v)}</b></div>`;
  const filas = [fila('El programa', c.programa), fila('Vino', c.vino, 'Botellas, copas y vino para llevar en las mismas cuentas'), fila('Lo demás', c.otros, 'Comida, bebidas y servicios')];
  if (c.ligadas.cuentas) filas.push(fila(`${c.ligadas.cuentas === 1 ? 'Otra cuenta' : `Otras ${c.ligadas.cuentas} cuentas`} de la misma mesa${c.digitos ? ' o tarjeta' : ''}`, c.ligadas.neto, c.ligadas.vino ? `${pesos(c.ligadas.vino)} de vino` : 'Esa misma visita'));
  const una = (y) => `<li style="padding: 8px 0; border-top: 1px solid ${C.raya2}; list-style: none;"><div style="display: flex; justify-content: space-between; gap: 10px;"><span>${esc(mayus(DIAS_C[new Date(`${y.f}T12:00:00Z`).getUTCDay()]))} ${esc(fc(y.f))} · ${esc(y.hora)}${y.mesa ? ` · ${esc(y.mesa)}` : ''}</span><b class="tab" style="font-weight: 650; white-space: nowrap;">${pesos(y.neto + y.ligadasNeto)}</b></div>
    <div style="font-size: 13.5px; color: ${C.tinta2};">${esc(y.pago)}${y.personas ? ` · ${num(y.personas)} ${y.personas === 1 ? 'persona' : 'personas'}` : ''}${y.vino + y.ligadasVino ? ` · vino ${pesos(y.vino + y.ligadasVino)}` : ''}${y.ligadas ? ` · ${y.ligadas === 1 ? 'otra cuenta' : `${y.ligadas} cuentas más`} ${pesos(y.ligadasNeto)}` : ''}</div></li>`;
  const nota = c.digitos ? '' : `<p style="margin: 6px 0 0; font-size: 13px; color: ${C.mut}; line-height: 1.45;">Cuentan las cuentas donde se cobró el programa y las otras de la misma mesa. Parrot no da los últimos 4 dígitos de la tarjeta, así que una compra aparte en la tienda todavía no se liga.</p>`;
  return `<div>${titulo('Lo que compraron')}<div style="display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;"><span class="cif tab" style="font-size: 24px; font-weight: 700;">${pesos(c.total)}</span><span style="color: ${C.tinta2};">sin IVA, ${num(c.cuentas)} ${c.cuentas === 1 ? 'cuenta' : 'cuentas'}${c.porPersona ? `, ${pesos(c.porPersona)} por persona` : ''}, ${esc(x.numeros.ventana || '')}</span></div>
    <div style="margin-top: 6px;">${filas.join('')}</div>${nota}
    <details style="margin-top: 8px;"><summary style="cursor: pointer; min-height: 44px; display: flex; align-items: center; font-size: 14.5px; font-weight: 650; color: ${C.acento};">Cada cuenta (${num(c.lista.length)}${c.cuentas > c.lista.length ? ` de ${num(c.cuentas)}` : ''})</summary><ul style="margin: 0; padding: 0;">${c.lista.map(una).join('')}</ul></details></div>`;
}

// ---- its hours against comparable weeks, and what a discount needs (Eric, 18 Dec 2026, the promotions strategy) ----
const d1 = (n) => (n == null ? '–' : (Math.round(n * 10) / 10).toLocaleString('es-MX'));
/** Guests a day in its hours while it runs, against the eight weeks before it; and the whole day, so a slot that grows
 *  by emptying the afternoon shows. */
function enHorario(x, o) {
  const h = x.numeros && x.numeros.horario; if (!h || x.clave || x.estado === 'idea') return '';
  const que = [h.horas ? `de ${h.horas[0]} a ${h.horas[1]}` : '', (x.dias || []).length ? `los ${y(x.dias.map((d) => DIAS[d]))}` : ''].filter(Boolean).join(', ');
  if (!h.dias) return `<div>${titulo('En su horario')}<p style="margin: 0; color: ${C.mut}; font-size: 14.5px;">Desde que empezó no hay días con conteo de Parrot${que ? ` (${esc(que)})` : ''}.${h.diasBase ? ` Antes de empezar venían ${d1(h.base)} por día.` : ''}</p></div>`;
  const dif = h.base != null && h.diasBase >= 2 ? h.prom - h.base : null, difT = dif == null ? '' : `${dif >= 0 ? '+' : ''}${d1(dif)} por día`;
  const bajo = h.horas && h.todoBase != null && h.diasBase >= 2 && dif > 0 && h.todoDia < h.todoBase - 0.5;
  return `<div>${titulo('En su horario')}<div style="display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;"><span class="cif tab" style="font-size: 24px; font-weight: 700;">${d1(h.prom)}</span><span style="color: ${C.tinta2};">personas por día${que ? `, ${esc(que)}` : ''}</span>${difT ? `<span class="tab" style="font-weight: 650; color: ${dif > 0 ? C.verde : dif < 0 ? C.rojo : C.mut};">${difT}</span>` : ''}</div>
    <p style="margin: 3px 0 0; font-size: 13.5px; color: ${C.mut}; line-height: 1.45;">${h.diasBase >= 2 ? `Antes de empezar: ${d1(h.base)} por día (${h.diasBase} días comparables).` : 'No hay suficientes días antes de empezar para comparar.'} En ${h.dias} ${h.dias === 1 ? 'día' : 'días'} medidos.${h.horas && h.todoBase != null ? ` Todo el día: ${d1(h.todoDia)} contra ${d1(h.todoBase)}.` : ''}</p>
    ${bajo ? `<div style="margin-top: 8px;">${aviso(C.ambar, C.ambarF, '<b>Su horario subió pero el día bajó:</b> puede estar moviendo a quien ya venía. Revisen la oferta.')}</div>` : ''}</div>`;
}
/** How many more guests a day it needs to pay for its discount or gift, and how many it brings so far. */
function equilibrioH(x, o) {
  const e = x.equilibrio; if (!e) return '';
  const cuerpo = e.falta === 'costo' ? `<span style="color: ${C.mut};">Pon el costo de servir a una persona para saber cuántas personas más necesita para pagarse.</span>`
    : e.perdida ? `<span style="color: ${C.rojo}; font-weight: 650;">Con ese ${x.descuento ? 'descuento' : 'regalo'}, cada persona deja pérdida.</span>`
    : e.porDia == null ? `<span style="color: ${C.mut};">Sin semanas antes con conteo de Parrot en su horario, todavía no se puede calcular.</span>`
    : `Para pagarse necesita <b class="tab">${num(e.porDia)} ${e.porDia === 1 ? 'persona más' : 'personas más'} por día</b> en su horario, sobre las ${d1(e.base)} que ya venían${o.dinero && e.dar ? ` (regala ${pesos(e.dar)} a cada una; cada persona de más deja ${pesos(e.aporta)})` : ''}.${e.extra != null && e.diasMedidos ? ` <span style="font-weight: 650; color: ${e.extra >= e.porDia ? C.verde : C.ambar};">Lleva ${e.extra >= 0 ? '+' : ''}${d1(e.extra)} por día.</span>` : ''}`;
  return `<div>${titulo('Para que se pague')}<p style="margin: 0; font-size: 14.5px; line-height: 1.5;">${cuerpo}</p></div>`;
}

// ---- the booking pace of the next eight weeks (Eric, 18 Dec 2026: every Monday, push what is behind) ----
/** The pace's words: how many dates are behind and ahead, and how much of a usual day is booked at each distance. */
const paso = (t) => { const m = /^([^:]{2,40}):\s*(.+)$/.exec(t); return m ? `<b style="font-weight: 650;">${esc(m[1])}:</b> ${esc(m[2])}` : esc(t); };
/** «Con quién» and «Cómo se da a conocer». The steps are a sequence in time, so they hang on a line, first to last. */
function plan(x, chico) {
  const fs = chico ? 14 : 15, et = (t) => `<span style="display: block; font-size: 13px; font-weight: 650; color: ${C.mut}; margin-bottom: 4px;">${t}</span>`;
  const con = x.aliados ? `<span style="display: block;">${et('Con quién')}<span style="display: block; font-size: ${fs}px; line-height: 1.5; color: ${C.tinta};">${esc(x.aliados)}</span></span>` : '';
  const ps = x.difusion || [];
  const pasos = ps.length ? `<span style="display: block;">${et('Cómo se da a conocer')}<span role="list" style="display: block;">${ps.map((p, i) => `<span role="listitem" style="display: block; position: relative; padding: 0 0 ${i < ps.length - 1 ? 9 : 0}px 20px; font-size: ${fs}px; line-height: 1.45; color: ${C.tinta};"><span aria-hidden="true" style="position: absolute; left: 2px; top: ${Math.round(fs * 0.4)}px; width: 8px; height: 8px; border-radius: 50%; background: ${C.acento};"></span>${i < ps.length - 1 ? `<span aria-hidden="true" style="position: absolute; left: 5.5px; top: ${Math.round(fs * 0.4) + 11}px; bottom: 0; width: 1px; background: ${C.raya};"></span>` : ''}${paso(p)}</span>`).join('')}</span></span>` : '';
  return con || pasos ? `<span style="display: flex; flex-direction: column; gap: ${chico ? 10 : 14}px;">${con}${pasos}</span>` : '';
}

// ---- the form ----
const campo = (et, html, ayuda = '') => `<label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 650; color: ${C.mut};">${et}${html}${ayuda ? `<span style="font-weight: 400; color: ${C.mut};">${ayuda}</span>` : ''}</label>`;
const ent = `width: 100%; min-height: 44px; padding: 9px 12px; border: 1px solid #c9c2b2; border-radius: 9px; background: ${C.hoja}; color: ${C.tinta}; font: 500 15px/1.4 Archivo, system-ui, sans-serif;`;
const caja = (n, v, extra = '') => `<input name="${n}" value="${esc(v ?? '')}" style="${ent}" ${extra}>`;
const area = (n, v, filas = 3) => `<textarea name="${n}" rows="${filas}" style="${ent} resize: vertical;">${esc(v ?? '')}</textarea>`;
/** A date field: a button that opens the house's calendar (diseno/app/calendario.js), with the value in a hidden input. */
const fecha = (n, v) => `<input type="hidden" name="${n}" value="${esc(v || '')}"><button type="button" data-fecha-campo="${n}" style="${ent} display: flex; align-items: center; justify-content: space-between; text-align: left; cursor: pointer;"><span>${v ? esc(mayus(fl(v))) : 'Elegir fecha'}</span><span style="color: ${C.mut};">${IC.cal(18)}</span></button>`;
export const textoFecha = (v) => (v ? mayus(fl(v)) : 'Elegir fecha');
// the lists the team writes itself (V10, Eric: "when someone's creating a program, they can create those steps and
// assets, the que necesita custom if they want"): one block per row, stacked on any screen, added and taken out in place
const filaEd = (tipo, html) => `<div data-fila="${tipo}" style="position: relative; display: flex; flex-direction: column; gap: 8px; padding: 10px 52px 10px 10px; border: 1px solid ${C.raya}; border-radius: 10px; background: ${C.hoja};">${html}<button type="button" data-quitar-fila aria-label="Quitar" title="Quitar" style="position: absolute; top: 6px; right: 4px; width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: transparent; color: ${C.mut}; cursor: pointer;">${svg('<path d="M7 7l10 10M17 7 7 17"/>', 18, 2)}</button></div>`;
const sub = (et, html, ayuda = '') => `<label style="display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; font-weight: 650; color: ${C.mut};">${et}${html}${ayuda ? `<span style="font-weight: 400;">${ayuda}</span>` : ''}</label>`;
const oculto = (k, v) => `<input type="hidden" data-k="${k}" value="${esc(v ?? '')}">`;
const recursoEd = (q = { t: 'sommelier', d: '' }) => filaEd('recurso', `<select data-k="t" aria-label="Qué necesita" style="${ent}">${Object.entries(RECURSOS).map(([k, t]) => `<option value="${k}"${q.t === k ? ' selected' : ''}>${t}</option>`).join('')}</select><input data-k="d" value="${esc(q.d)}" maxlength="80" aria-label="El detalle" placeholder="El detalle: quién, cuál, cuánto" style="${ent}">`);
const pasoEd = (s = { antes: 14, quien: '', que: '' }) => filaEd('paso', `${oculto('id', s.id)}${oculto('hecho', s.hecho ? '1' : '')}${oculto('por', s.por)}${sub('Qué hay que hacer', `<input data-k="que" value="${esc(s.que)}" maxlength="300" style="${ent}">`)}${sub('Días antes de empezar', `<input data-k="antes" type="number" inputmode="numeric" step="1" value="${esc(s.antes)}" style="${ent}">`, '0: el día que empieza. −7: una semana después.')}${sub('Quién', `<input data-k="quien" value="${esc(s.quien)}" maxlength="60" style="${ent}">`)}`);
const assetEd = (a = { que: '', donde: '' }) => filaEd('asset', `${oculto('id', a.id)}${oculto('hecho', a.hecho ? '1' : '')}${oculto('texto', a.texto)}${sub('Qué pieza', `<input data-k="que" value="${esc(a.que)}" maxlength="80" placeholder="Reel de 15 s" style="${ent}">`)}${sub('Dónde se publica', `<input data-k="donde" value="${esc(a.donde)}" maxlength="60" placeholder="Instagram" style="${ent}">`)}`);
const fechaEd = (s = { fecha: '', mes: '', hora: '', que: '' }) => filaEd('fecha', `${oculto('id', s.id)}${sub('Qué', `<input data-k="que" value="${esc(s.que)}" maxlength="120" placeholder="Posada del Club" style="${ent}">`)}${sub('Día', `<input data-k="fecha" type="date" value="${esc(s.fecha || '')}" style="${ent}">`)}${sub('O solo el mes, si el día no está', `<input data-k="mes" type="month" value="${esc(s.fecha ? '' : s.mes || '')}" style="${ent}">`)}${sub('Hora', `<input data-k="hora" type="time" step="900" value="${esc(s.hora || '')}" style="${ent}">`)}`);
const PLANTILLAS = { recurso: recursoEd, paso: pasoEd, asset: assetEd, fecha: fechaEd };
export const filaNueva = (tipo) => (PLANTILLAS[tipo] ? PLANTILLAS[tipo]() : '');
const listaEd = (tipo, et, filas, agregar, plegada, ayuda = '') => {
  const cuerpo = `${ayuda ? `<p style="margin: 0; font-size: 13px; color: ${C.mut}; line-height: 1.45;">${ayuda}</p>` : ''}<div data-filas="${tipo}" style="display: flex; flex-direction: column; gap: 8px;">${filas}</div><button type="button" data-agregar="${tipo}" style="${btn(false, 'align-self: flex-start;')}">${IC.mas(16)}${agregar}</button>`;
  return plegada ? `<details style="border: 1px solid ${C.raya}; border-radius: 10px; padding: 0 12px;"><summary style="display: flex; align-items: center; justify-content: space-between; min-height: 46px; font-size: 13px; font-weight: 650; color: ${C.mut}; cursor: pointer; list-style: none;">${et}${svg('<path d="m6 9 6 6 6-6"/>', 16, 2)}</summary><div style="display: flex; flex-direction: column; gap: 10px; padding-bottom: 12px;">${cuerpo}</div></details>`
    : `<div style="display: flex; flex-direction: column; gap: 8px;"><span style="font-size: 13px; font-weight: 650; color: ${C.mut};">${et}</span>${cuerpo}</div>`;
};
function editoresV10(x) {
  const ps = x.plan || [], as = x.assets || [];
  const esf = `<div style="display: flex; flex-direction: column; gap: 6px;"><span style="font-size: 13px; font-weight: 650; color: ${C.mut};">Esfuerzo</span><div role="radiogroup" aria-label="Esfuerzo" style="display: flex; flex-wrap: wrap; gap: 6px;">${[['', 'Sin decir'], ...Object.entries(ESFUERZO)].map(([k, t]) => `<label style="display: inline-flex; align-items: center; gap: 7px; min-height: 40px; padding: 0 12px; border-radius: 20px; border: 1px solid #c9c2b2; font-size: 14px; font-weight: 600; color: ${C.tinta}; cursor: pointer;"><input type="radio" name="esfuerzo" value="${k}"${(x.esfuerzo || '') === k ? ' checked' : ''} style="width: 17px; height: 17px; margin: 0; accent-color: ${C.acento};">${t}</label>`).join('')}</div></div>`;
  return `${listaEd('recurso', 'Qué necesita', (x.recursos || []).map(recursoEd).join(''), 'Agregar', false, 'El sommelier, la cocina, el equipo, un espacio, un descuento, aliados; o lo que sea, en «Otro».')}
  ${esf}
  ${listaEd('paso', `Plan de lanzamiento${ps.length ? ` (${ps.length} ${ps.length === 1 ? 'paso' : 'pasos'}${x.planSugerido ? ', sugerido' : ''})` : ''}`, ps.map(pasoEd).join(''), 'Agregar paso', true, 'Cada paso con cuántos días antes de empezar, y quién. Sin pasos, Pulso sugiere un plan mientras no empiece.')}
  ${listaEd('asset', `Assets${as.length ? ` (${as.length})` : ''}`, as.map(assetEd).join(''), 'Agregar asset', true)}
  ${listaEd('fecha', `Fechas propias${(x.fechas || []).length ? ` (${x.fechas.length})` : ''}`, (x.fechas || []).map(fechaEd).join(''), 'Agregar fecha', !(x.fechas || []).length, 'Para lo que no es cada semana, como los encuentros del Círculo: con fechas, sale en el calendario solo esos días.')}`;
}
export function formulario(x, o) {
  const { dinero } = o, nuevo = !x.id, objetivos = x.objetivos || [];
  const sel = (n, ops, v) => `<select name="${n}" style="${ent}">${ops.map(([k, t]) => `<option value="${k}"${String(v ?? '') === String(k) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const objs = `<div role="group" aria-label="Para qué" style="display: flex; flex-wrap: wrap; gap: 6px;">${Object.keys(OBJ).map((k) => `<label style="display: inline-flex; align-items: center; gap: 7px; min-height: 40px; padding: 0 12px; border-radius: 20px; border: 1px solid #c9c2b2; font-size: 14px; font-weight: 600; color: ${C.tinta}; cursor: pointer;"><input type="checkbox" name="objetivos" value="${k}"${objetivos.includes(k) ? ' checked' : ''} style="width: 17px; height: 17px; accent-color: ${C.acento};">${OBJ[k]}</label>`).join('')}</div>`;
  return `<form data-programa-form style="display: flex; flex-direction: column; gap: 14px;" novalidate>
  ${campo('Nombre', caja('titulo', x.titulo, 'required maxlength="120"'))}
  ${campo('En una línea', caja('gancho', x.gancho, 'maxlength="240"'), 'La frase que la vende.')}
  <div style="display: flex; flex-direction: column; gap: 6px;"><span style="font-size: 13px; font-weight: 650; color: ${C.mut};">Para qué</span>${objs}</div>
  ${campo('Cómo corre', sel('tipo', [['promocion', 'Con fechas'], ['continuo', 'Cada semana']], x.tipo))}
  ${campo('Empieza', fecha('desde', x.desde))}
  ${campo('Termina', fecha('hasta', x.hasta), 'Si corre cada semana sin fin, déjalo vacío.')}
  <div style="display: flex; flex-direction: column; gap: 6px;"><span style="font-size: 13px; font-weight: 650; color: ${C.mut};">Días que corre</span><div role="group" aria-label="Días que corre" style="display: flex; flex-wrap: wrap; gap: 6px;">${[3, 4, 5, 6, 0].map((d) => `<label style="display: inline-flex; align-items: center; gap: 7px; min-height: 40px; padding: 0 12px; border-radius: 20px; border: 1px solid #c9c2b2; font-size: 14px; font-weight: 600; color: ${C.tinta}; cursor: pointer;"><input type="checkbox" name="dias" value="${d}"${(x.dias && x.dias.length ? x.dias : x.diaSemana != null ? [x.diaSemana] : []).includes(d) ? ' checked' : ''} style="width: 17px; height: 17px; accent-color: ${C.acento};">${mayus(DIAS[d])}</label>`).join('')}</div><span style="font-size: 13px; color: ${C.mut};">Ninguno: todos los días. Con días, la ficha compara esos días contra el año pasado y contra las semanas de antes.</span></div>
  ${campo('Empieza a las', caja('hora_desde', x.horaDesde, 'type="time" step="900"'), 'Para medir solo su horario (una cata de las 11, por ejemplo). Vacío: todo el día.')}
  ${campo('Termina a las', caja('hora_hasta', x.horaHasta, 'type="time" step="900"'))}
  ${campo('Cuándo, en palabras', caja('cuando', x.cuando, 'maxlength="80"'))}
  ${campo('Formato', caja('formato', x.formato, 'maxlength="240"'), 'Horario, cuánto dura y cuántos lugares.')}
  ${campo('Meta de personas', caja('meta_personas', x.metaPersonas, 'inputmode="numeric"'), x.estimado ? `El estimado es ${num(x.estimado.personas)}.` : '')}
  ${x.precio !== undefined || nuevo ? campo('Precio por persona, con IVA', caja('precio', x.precio, 'inputmode="numeric"')) : ''}
  ${dinero ? campo('Meta de venta, en pesos', caja('meta_pesos', x.metaPesos, 'inputmode="numeric"')) + campo('Presupuesto del mes, en pesos', caja('presupuesto', x.presupuesto, 'inputmode="numeric"'), 'Música, impresos, anuncios, lo que cueste montarlo.') : ''}
  ${campo('La experiencia', area('idea', x.idea, 4))}
  ${campo('Con quién', area('aliados', x.aliados, 4), 'Un chef de otro restaurante, un hotel, una marca o un productor, un festival, creadores.')}
  ${campo('Cómo se da a conocer', area('difusion', (x.difusion || []).join('\n'), 7), 'Un paso por línea, con cuándo: «6 semanas antes: …». El más anticipado fija el día para empezar.')}
  ${editoresV10(x)}
  ${campo('Cómo se mide', area('medir', x.medir, 2))}
  ${campo('Producto en Parrot', caja('producto', x.producto, 'maxlength="60"'), 'Las palabras con que aparece en Parrot; con ellas Pulso cuenta lo vendido.')}
  ${campo('Descuento que da en Parrot (%)', caja('descuento', x.descuento, 'inputmode="numeric"'), 'Solo si es un descuento: Pulso cuenta las cuentas cerradas con ese %.')}
  ${campo('Código en Parrot', caja('codigo', x.codigo, 'maxlength="40" autocapitalize="characters"'), 'El código o nombre del descuento que usa el equipo en caja (EARLY25, por ejemplo).')}
  ${x.costo !== undefined || nuevo ? campo('Regala por persona, en pesos', caja('regalo', x.regalo, 'inputmode="numeric"'), 'Si no es un %: lo que cuesta lo que se regala (una copa, por ejemplo).') + campo('Costo de servir a una persona, en pesos', caja('costo', x.costo, 'inputmode="numeric"'), 'Comida y vino. Con el precio y lo que regala, la ficha dice cuántas personas más necesita para pagarse.') : ''}
  ${campo('Premio por reservar con tiempo: días antes', caja('anticipacion_min', x.anticipacionMin, 'inputmode="numeric"'), 'Solo si premia reservar con anticipación (14, por ejemplo). Pulso marca en la reservación a quien califica.')}
  <input type="hidden" name="solo_efectivo" value="0"><label style="display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 15px; font-weight: 600; color: ${C.tinta}; cursor: pointer;"><input type="checkbox" name="solo_efectivo" value="1"${x.soloEfectivo ? ' checked' : ''} style="width: 18px; height: 18px; accent-color: ${C.acento};">El descuento es solo pagando en efectivo</label>
  ${campo('Responsable', caja('responsable', x.responsable, 'maxlength="80"'))}
  <p data-aviso role="status" style="margin: 0; color: ${C.rojo}; font-weight: 600; min-height: 1em;"></p>
  <div style="display: flex; gap: 8px;"><button type="submit" style="${btn(true, 'flex: 1 1 0;')}">${nuevo ? 'Crear programa' : 'Guardar'}</button><button type="button" data-accion="cancelar" style="${btn(false, 'flex: 1 1 0;')}">Cancelar</button></div>
</form>`;
}
