// Plan de 90 días on real data: the initiatives (table `iniciativas`, and the campaigns of the tasks that have no row yet),
// each with its tasks (the tasks whose `lote` is its name), in the shape the kit's screens take (kit/fh.js). Pure; what a
// person typed is escaped.
import { esc, dias, plural, corta, MES, fechaCorta, buzon, quien } from './vivo.js';
import { pc } from './num.js';
import { pestanasPlan } from './plan.js';

const dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, larga = (d) => `${+d.slice(8, 10)} de ${MES[+d.slice(5, 7) - 1]}`;
const esF = (d) => /^\d{4}-\d\d-\d\d$/.test(d || '');
const ORDEN = { Atrasada: 0, 'En riesgo': 1, 'En tiempo': 2, 'Sin tareas': 3, Hecha: 4 };
export const claveIni = (nombre) => encodeURIComponent(nombre);

/** Every initiative this person sees, with its tasks and where it stands. */
export function iniciativas(D) {
  const hoy = D.hoy, R = D.iniciativas || [], T = D.tareas || [];
  const nombres = [...new Set([...R.map((r) => r.nombre), ...T.map((t) => String(t.lote || '').trim()).filter((l) => l && l !== 'Leads')])];
  return nombres.map((nombre) => {
    const r = R.find((x) => x.nombre === nombre) || null, L = T.filter((t) => t.lote === nombre), A = L.filter((t) => t.estado !== 'hecha').sort((a, b) => (a.vence < b.vence ? -1 : 1));
    const h = L.length - A.length, venc = A.filter((t) => t.vence < hoy), sig = A[0] || null, por = {};
    for (const t of L) por[t.persona] = (por[t.persona] || 0) + 1;
    const lleva = (r && r.lleva) || Object.entries(por).sort((a, b) => b[1] - a[1]).map(([p]) => p).join(' y ') || 'Dirección';
    const cerca = r && esF(r.limite) && dias(hoy, r.limite) <= 14 && L.length && h / L.length < 0.5;
    const estado = (r && r.cerrada) || (L.length && !A.length) ? ['Hecha', 'g'] : !L.length ? ['Sin tareas', 'n'] : venc.length ? ['Atrasada', 'r']
      : (sig && !sig.vista && dias(hoy, sig.vence) <= 2) || cerca ? ['En riesgo', 'a'] : ['En tiempo', 'g'];
    return { nombre, r, L, A, h, venc, sig, lleva, estado, visible: r ? !!r.visible : true };
  }).sort((a, b) => ORDEN[a.estado[0]] - ORDEN[b.estado[0]] || ((a.sig || {}).vence || '9') .localeCompare((b.sig || {}).vence || '9') || a.nombre.localeCompare(b.nombre, 'es'));
}
const tardeDe = (t, hoy) => (!t ? null : t.vence < hoy ? [`Vencida ${plural(dias(t.vence, hoy), 'día', 'días')}`, 'r'] : !t.vista ? ['sin abrir', 'a'] : null);
const fila = (D, x, sel) => ({ k: claveIni(x.nombre), nombre: esc(x.nombre), estado: x.estado[0], tono: x.estado[1],
  porque: x.r && x.r.porque ? esc(corta(x.r.porque, 160)) : 'Falta decir por qué importa.',
  sig: x.sig ? `${esc(corta(x.sig.titulo, 70))} · ${esc(x.sig.persona)} · ${fechaCorta(x.sig.vence, D.hoy).toLowerCase()}` : x.L.length ? 'Nada pendiente' : 'Todavía no tiene tareas',
  tarde: tardeDe(x.sig, D.hoy), lleva: `La lleva ${esc(x.lleva)}`, limite: x.r && esF(x.r.limite) ? `fecha límite ${dm(x.r.limite)}` : 'sin fecha límite', h: x.h, t: x.L.length, sel });

/** The card of one initiative (kit: fh.ini_ficha). */
export function fichaIni(D, x) {
  const hoy = D.hoy, n = x.venc.length, r = x.r, L = [...x.A, ...x.L.filter((t) => t.estado === 'hecha')];
  const aviso = x.estado[0] === 'Atrasada' ? [`Atrasada: ${plural(n, 'tarea vencida', 'tareas vencidas')}`, 'r'] : x.estado[0] === 'En riesgo' ? [x.sig && !x.sig.vista ? 'En riesgo: la siguiente tarea no se ha abierto' : 'En riesgo: la fecha límite está cerca', 'a']
    : x.estado[0] === 'Hecha' ? ['Todas sus tareas están hechas', 'g'] : null;
  return { kicker: `Iniciativa · la lleva ${esc(x.lleva)}`, nombre: esc(x.nombre), aviso, porque: r && r.porque ? esc(r.porque) : '',
    datos: [['Cómo se mide', r && r.mide ? esc(r.mide) : 'Sin decir'], ['Fecha límite', r && esF(r.limite) ? larga(r.limite) : 'Sin fecha'], ['Quién la ve', x.visible ? 'Todo el equipo' : 'Solo administradores']],
    cuenta: `${x.h} de ${x.L.length}`,
    tareas: L.slice(0, 8).map((t) => { const hecha = t.estado === 'hecha', td = hecha ? null : tardeDe(t, hoy);
      return { titulo: esc(t.titulo), quien: esc(t.persona), cuando: hecha ? `hecha el ${dm(t.hecha_fecha || t.vence)}` : fechaCorta(t.vence, hoy).toLowerCase(), hecha,
        chips: [...(t.prioridad === 'Alta' && !hecha ? [['Alta', 'acc']] : []), ...(td ? [[td[0][0].toUpperCase() + td[0].slice(1), td[1]]] : [])], ir: `#/tareas/${t.id}` }; }),
    resto: L.length > 8 ? `Ver las ${L.length}` : '', ir_resto: L.length > 8 ? '#/tareas' : '', admin: !!D.yo.admin, visible: x.visible };
}

// ---------------- Sorting and filtering the plan (the same sheet as Inicio's, kit: fg.orden_hoja) ----------------
export const ORDEN_INI = [['Lo atrasado primero', 'Atrasadas y en riesgo arriba'], ['Fecha límite', 'La más cercana primero'], ['Nombre', 'De la A a la Z']];
const eleccionIni = (est) => ({ orden: ORDEN_INI.some(([o]) => o === est.iOrden) ? est.iOrden : ORDEN_INI[0][0], persona: est.iPersona || '' });
const deLaPersona = (x, p) => !p || x.L.some((t) => t.persona === p) || x.lleva.includes(p);
const ordenaIni = (L, orden) => (orden === 'Nombre' ? [...L].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  : orden === 'Fecha límite' ? [...L].sort((a, b) => ((a.r && esF(a.r.limite) ? a.r.limite : '9') < (b.r && esF(b.r.limite) ? b.r.limite : '9') ? -1 : 1) || a.nombre.localeCompare(b.nombre, 'es')) : L);
/** Who has tasks in the plan's initiatives, for the Persona filter. */
const gentePlan = (I) => [...new Set(I.flatMap((x) => x.L.map((t) => t.persona)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
/** The sort-and-filter sheet of Plan de 90 días. */
export function ordenIni(D, est = {}) {
  const e = eleccionIni(est), I = iniciativas(D).filter((x) => deLaPersona(x, e.persona)), A = I.filter((x) => x.estado[0] !== 'Hecha'), H = I.length - A.length, n = est.hechas ? H : A.length;
  return { sub: 'Plan de 90 días', titulo_ini: 'Persona', ordenes: ORDEN_INI.map(([t, s]) => [t, s, e.orden === t]),
    mostrar: [['Por hacer', plural(A.length, 'iniciativa abierta', 'iniciativas abiertas'), !est.hechas], ['Hechas', H ? plural(H, 'terminada', 'terminadas') : 'Ninguna terminada', !!est.hechas]],
    iniciativas: [['Todos', !e.persona], ...gentePlan(iniciativas(D)).map((p) => [esc(p), e.persona === p])], ver: n ? `Ver ${plural(n, 'iniciativa', 'iniciativas')}` : 'Cerrar' };
}

/** The 90-day plan on the computer (kit: fh.plan90_comp). est: { hechas, elegida (a key, null when closed) } */
export function plan90Comp(D, est = {}) {
  const yo = D.yo, hoy = D.hoy, e = eleccionIni(est), I = ordenaIni(iniciativas(D).filter((x) => deLaPersona(x, e.persona)), e.orden), mias = I, abiertas = mias.filter((x) => x.estado[0] !== 'Hecha'), hechas = mias.filter((x) => x.estado[0] === 'Hecha');
  const ver = est.hechas ? hechas : abiertas, el = est.elegida === null ? null : ver.find((x) => claveIni(x.nombre) === est.elegida) || mias.find((x) => claveIni(x.nombre) === est.elegida) || ver[0] || null;
  const T = abiertas.flatMap((x) => x.L), h = T.filter((t) => t.estado === 'hecha').length, V = T.filter((t) => t.estado !== 'hecha' && t.vence < hoy).sort((a, b) => (a.vence < b.vence ? -1 : 1));
  const prox = T.filter((t) => t.estado !== 'hecha' && t.vence >= hoy).sort((a, b) => (a.vence < b.vence ? -1 : 1))[0], at = abiertas.filter((x) => x.estado[0] === 'Atrasada').length, ri = abiertas.filter((x) => x.estado[0] === 'En riesgo').length;
  const ocultas = abiertas.filter((x) => !x.visible).length;
  return { titulo: 'Plan de 90 días', kicker: '', pestanas: pestanasPlan(D, false), buzon: buzon(D), quien: quien(yo).etiqueta, panel: '',
    banda: [['Iniciativas', String(abiertas.length), `${[at && plural(at, 'atrasada', 'atrasadas'), ri && `${ri} en riesgo`].filter(Boolean).join(' y ') || 'Ninguna atrasada'}.${yo.admin ? (ocultas ? ` ${plural(ocultas, 'la ves solo tú', 'las ves solo tú')}.` : ' Todas las ve el equipo.') : ''}`, null, null, null],
      ['Tareas de las iniciativas', `${h} de ${T.length}`, 'Hechas.', pc(h, T.length) || 0, null, null],
      ['Tareas vencidas', String(V.length), V.length ? `La más vieja: ${esc(corta(V[0].titulo, 40))}, ${plural(dias(V[0].vence, hoy), 'día', 'días')}.` : 'Ninguna.', null, null, V.length ? 'r' : null],
      ['Lo que sigue', prox ? fechaCorta(prox.vence, hoy) : '—', prox ? `${esc(corta(prox.titulo, 50))} · ${esc(prox.persona)}.${prox.vista ? '' : ' Todavía no la abre.'}` : 'Nada pendiente.', null, null, null]],
    boton: yo.admin ? 'Nueva iniciativa' : '', controles: [['Persona', e.persona ? esc(e.persona) : 'Todos'], ['Ordenar', e.orden]],
    nota: est.hechas ? 'Las iniciativas que ya terminaron.' : 'Cada iniciativa es lo que Dirección quiere lograr, con su porqué. Sus tareas le llegan a cada quien arriba de su Inicio. Lo atrasado primero.',
    filas: ver.map((x) => fila(D, x, !!el && x === el)), hechas: est.hechas ? ['Por hacer', String(abiertas.length)] : hechas.length ? ['Hechas', String(hechas.length)] : [],
    vacio: e.persona && !mias.length ? `${esc(e.persona)} no tiene tareas en ninguna iniciativa.` : est.hechas ? 'Ninguna terminada todavía.' : yo.admin ? 'Todavía no hay iniciativas. Crea la primera: lo que quieres lograr y por qué.' : 'Dirección todavía no muestra iniciativas.',
    ficha: el ? fichaIni(D, el) : null,
    compromisos: yo.dueno && (D.plan || []).length ? [`Tus compromisos del plan: ${(D.plan || []).filter((c) => c.estado !== 'hecho').length} por hacer`, '#/plan/compromisos'] : [],
    elegida: el ? claveIni(el.nombre) : '' };
}

/** The 90-day plan on the phone (kit: fh.plan90_tel). */
export function plan90Tel(D) {
  const yo = D.yo, hoy = D.hoy, I = iniciativas(D).filter((x) => x.estado[0] !== 'Hecha'), p = yo.persona;
  const mias = yo.admin && !p ? I : I.filter((x) => x.L.some((t) => t.persona === p) || x.lleva.includes(p)), otras = I.filter((x) => !mias.includes(x));
  const T = mias.flatMap((x) => x.L.filter((t) => !p || t.persona === p)), A = T.filter((t) => t.estado !== 'hecha'), V = A.filter((t) => t.vence < hoy);
  const tarj = (x) => { const s = p ? x.A.find((t) => t.persona === p) || x.sig : x.sig;
    return { ...fila(D, { ...x, sig: s }, false), quien_sig: p && s && s.persona === p ? 'Tu siguiente:' : 'Siguiente:', sig: s ? `${esc(corta(s.titulo, 60))}${p && s.persona === p ? '' : ` · ${esc(s.persona)}`}` : 'Nada pendiente', tarde: tardeDe(s, hoy) }; };
  return { pestanas: pestanasPlan(D, true), buzon: buzon(D), boton: yo.admin ? 'Nueva iniciativa' : '',
    banda: yo.admin && !p ? [['Iniciativas', String(I.length), `${plural(I.filter((x) => x.estado[0] === 'Atrasada').length, 'atrasada', 'atrasadas')}.`, I.some((x) => x.estado[0] === 'Atrasada') ? 'r' : null],
      ['Tareas vencidas', String(V.length), V.length ? `La más vieja: ${esc(corta(V.sort((a, b) => (a.vence < b.vence ? -1 : 1))[0].titulo, 40))}.` : 'Ninguna.', V.length ? 'r' : null]]
      : [['Tus iniciativas', String(mias.length), mias.length ? `${esc(mias.slice(0, 3).map((x) => x.nombre).join(', '))}.` : 'Ninguna por ahora.', null],
        ['Tus tareas de las iniciativas', `${A.length} por hacer`, V.length ? `${plural(V.length, 'vencida', 'vencidas')}: ${esc(corta(V[0].titulo, 40))}.` : 'Ninguna vencida.', V.length ? 'r' : null]],
    tarjetas: mias.map(tarj), nota: p ? 'Tus tareas de cada iniciativa están arriba de tu Inicio. Aquí ves para qué son.' : '', vacio: 'Ninguna iniciativa tuya por ahora.',
    otros_titulo: 'Del resto del equipo', otros: otras.map((x) => [claveIni(x.nombre), esc(x.nombre), `${esc(x.lleva)} · ${x.h} de ${x.L.length}`]) };
}
export const iniDe = (D, k) => iniciativas(D).find((x) => claveIni(x.nombre) === k) || null;
