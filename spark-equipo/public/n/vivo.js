// The live side of the new app: what /api/data answers, read once, and for each screen that is wired the function that
// turns that answer into what the kit's screen takes (diseno/kit/fv.py). The functions are pure and tested without a
// browser (test/vivo.test.js). Everything a person typed is escaped here: the kit places text as it gets it.
let pedido = null;
/** The model of today's API (GET /api/data), asked for once. `otra` asks again. */
export async function datos(otra) {
  if (!pedido || otra) pedido = fetch(new URL('../api/data', import.meta.url), { cache: 'no-store' }).then(async (r) => { if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(`api ${r.status}`), { status: r.status, texto: j.error || '' }); } return r.json(); });
  try { return await pedido; } catch (e) { pedido = null; throw e; }
}

/** Saves through one of the routes today's app already uses (POST /api/<ruta>), then reads the model again. */
export async function guarda(ruta, cuerpo) {
  const r = await fetch(new URL(`../api/${ruta}`, import.meta.url), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'No se pudo guardar. Inténtalo otra vez.');
  await datos(true);
  return j;
}

export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const DIA3 = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// dates are 'YYYY-MM-DD' and are days, not moments: all the arithmetic is in UTC so no time zone moves one
export const utc = (s) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));
export const masDias = (s, n) => new Date(utc(s).getTime() + n * 864e5).toISOString().slice(0, 10);
/** The first phone number in what somebody typed ("415 152 0000 / 415 111 2222" has two): its digits, to call it. */
export const primerTel = (tel) => { for (const t of String(tel || '').split(/[/,;|]|\s[yo]\s/i)) { const d = t.replace(/\D/g, ''); if (d.length >= 7) return d; } return String(tel || '').replace(/\D/g, ''); };
/** That number as WhatsApp wants it: with the country in front (52 for ten digits in Mexico, 1 for an account in the United States). */
export const paraWa = (tel, fuera = false) => { const d = primerTel(tel); return d.length === 10 ? (fuera ? '1' : '52') + d : d.length === 13 && d.startsWith('521') ? `52${d.slice(3)}` : d; };
export const dias = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const plural = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);
/** 'Vie 18' while the date is near, '12 ene' once it is more than two weeks away. */
export const fechaCorta = (s, hoy) => (Math.abs(dias(hoy, s)) <= 14 ? `${DIA3[utc(s).getUTCDay()]} ${+s.slice(8, 10)}` : `${+s.slice(8, 10)} ${MES[+s.slice(5, 7) - 1].slice(0, 3)}`);
/** A long text cut at a word, for a line of a list. */
export const corta = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '').replace(/[.,;:]$/, '') + '…'; };

/** Who asked for a task, by first name. The owner's two logins carry other names in the Hub ("Tito Alba", "Eric Maycotte"). */
export const pidio = (n) => (/^(tito alba|eric)\b/i.test(n || '') ? 'Eric' : String(n || 'Dirección').split(' ')[0]);

// Where a screen of today's app lives in the new one (the notes Spark writes name a screen of today's).
export const RUTA_DE = { hoy: '#/inicio', tareas: '#/tareas', buzon: '#/buzon', seguimiento: '#/cuentas/seguimiento', clientes: '#/cuentas/comova', directorio: '#/cuentas/directorio', cobranza: '#/cuentas/cobranza',
  copeo: '#/cuentas/seguimiento', encuestas: '#/cuentas/directorio', leads: '#/prospectos/leads', zonas: '#/prospectos/zonas', distribuidores: '#/prospectos/distribuidores', ventas: '#/ventas/mes', semanas: '#/ventas/semanas',
  kpis: '#/ventas/kpis', revision: '#/ventas/confirmar', efectividad: '#/ventas/efectividad', lunes: '#/plan/lunes', plan: '#/plan/90', eventos: '#/plan/eventos', estrategia: '#/plan/estrategia',
  materiales: '#/recursos/materiales', premios: '#/recursos/premios', ajustes: '#/ajustes' };
// A moment (ISO, UTC) as its day and hour in San Miguel de Allende (UTC-6 all year).
export const momento = (iso) => { const t = new Date(Date.parse(iso) - 6 * 36e5).toISOString(); return { dia: t.slice(0, 10), hora: t.slice(11, 16) }; };
// A day said the way people do, against today: Hoy, Ayer, the weekday within the week, then the date.
export const cuando = (dia, hoy) => { const d = dias(dia, hoy); return d === 0 ? 'Hoy' : d === 1 ? 'Ayer' : d > 1 && d < 7 ? DIA[utc(dia).getUTCDay()][0].toUpperCase() + DIA[utc(dia).getUTCDay()].slice(1) : `${+dia.slice(8, 10)} ${MES[+dia.slice(5, 7) - 1].slice(0, 3)}`; };

/** Who is signed in, as the top bar says it, and which of the two apps they walk. */
export const quien = (yo) => ({ rol: yo.admin ? 'dir' : 'rep', etiqueta: yo.dueno ? 'Eric · Dirección' : yo.admin ? `${yo.persona || yo.nombre} · Dirección` : (yo.persona || yo.nombre) });
/** The number on the bell: Eric's questions still open for this person (all of them for Dirección). */
// The number on the bell: questions without an answer and, for a rep, the notes from Dirección not seen yet.
export const buzon = (D) => (D.preguntas || []).filter((p) => !p.respondida && (D.yo.admin || p.para === D.yo.persona)).length + (D.yo.admin ? 0 : (D.notas || []).filter((n) => n.para === D.yo.persona && !n.vista).length)
  // and what is answered right in the Buzón: one's own orders still to say what they are; for Dirección, what people asked on their tasks
  + (D.revision || []).filter((r) => r.estado === 'pendiente' && D.yo.persona && r.vendedor === D.yo.persona).length
  + (D.yo.admin ? (D.tareas || []).filter((t) => t.estado !== 'hecha' && (t.pide_fecha || (t.pregunta && !t.respuesta))).length : 0);

// ---------------- Tareas, phone (kit: fv.tareas_tel) ----------------
// est: { filtro: 'Por hacer' | 'Alta' | 'Vencidas' | 'Hechas', todas: show every task of "Después" }
export function tareasTel(D, est = {}) {
  const hoy = D.hoy, yo = D.yo, filtro = est.filtro || 'Por hacer', mes = hoy.slice(0, 7);
  // Tareas is what Dirección asks; the CRM's follow-ups live with their accounts (Cuentas) and folded on Inicio
  const T = (D.tareas || []).filter((t) => (yo.admin || t.persona === yo.persona) && t.tipo !== 'seguimiento');
  const orden = (a, b) => (a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : a.id - b.id);
  const ab = T.filter((t) => t.estado !== 'hecha').sort(orden), alta = ab.filter((t) => t.prioridad === 'Alta'), venc = ab.filter((t) => t.vence < hoy);
  const hechas = T.filter((t) => t.estado === 'hecha' && (t.hecha_fecha || '').slice(0, 7) === mes).sort((a, b) => (a.hecha_fecha < b.hecha_fecha ? 1 : a.hecha_fecha > b.hecha_fecha ? -1 : b.id - a.id));
  const aTiempo = hechas.filter((t) => t.hecha_fecha <= t.vence).length, hace7 = masDias(hoy, -7);
  const vencAntes = T.filter((t) => t.vence < hace7 && (t.estado !== 'hecha' || (t.hecha_fecha || '') > hace7)).length;
  const de = (t) => (yo.admin ? t.persona : t.tipo === 'seguimiento' ? 'Seguimiento del CRM' : `De ${pidio(t.creada_por)}`);
  const fila = (t) => { const d = dias(hoy, t.vence);
    return { k: t.id, titulo: esc(t.titulo), sub: esc([de(t), d < 0 ? `era para el ${DIA[utc(t.vence).getUTCDay()]} ${+t.vence.slice(8, 10)}` : corta(t.detalle, 64)].filter(Boolean).join(' · ')),
      cuando: d < 0 ? `Vencida ${plural(-d, 'día', 'días')}` : d === 0 ? 'Hoy' : fechaCorta(t.vence, hoy), tono: d < 0 ? 'r' : d === 0 ? 'a' : 'n', prioridad: t.prioridad || 'Normal', campana: esc(t.lote || '') }; };
  const hecha = (t) => ({ k: t.id, titulo: esc(t.titulo), sub: esc([de(t), corta(t.nota, 64)].filter(Boolean).join(' · ')), cuando: `Hecha ${fechaCorta(t.hecha_fecha, hoy)}`, tono: t.hecha_fecha <= t.vence ? 'g' : 'a', prioridad: 'Normal', campana: esc(t.lote || '') });
  const banda = [['Por hacer', String(ab.length), (alta.length ? `${alta.length === 1 ? '1 es' : `${alta.length} son`} de prioridad alta. ` : '') + `Esta semana: ${ab.filter((t) => t.vence <= masDias(hoy, 7)).length}.`, null, null],
    ['Vencidas', String(venc.length), `La semana pasada: ${vencAntes}.`, null, venc.length ? 'r' : null],
    [`Hechas a tiempo en ${MES[+hoy.slice(5, 7) - 1]}`, `${aTiempo} de ${hechas.length}`, '', hechas.length ? Math.round(aTiempo / hechas.length * 100) : null, null]];
  const filtros = [['Por hacer', ab.length, 'n'], ['Alta', alta.length, 'acc'], ['Vencidas', venc.length, 'r'], ['Hechas', hechas.length, 'g']];
  const base = { buzon: buzon(D), banda, filtros, filtro, nota: 'Por fecha. Las de prioridad alta llevan la etiqueta Alta.', vencidas: [], grupos: [], resto: '' };
  if (filtro === 'Hechas') return { ...base, nota: 'La más reciente primero.', grupos: [[`Hechas en ${MES[+hoy.slice(5, 7) - 1]}`, hechas.length, hechas.map(hecha)]] };
  if (filtro === 'Vencidas') return { ...base, nota: 'La más atrasada primero.', vencidas: venc.map(fila) };
  const L = filtro === 'Alta' ? alta : ab, en7 = masDias(hoy, 7);
  const hoyL = L.filter((t) => t.vence === hoy), sem = L.filter((t) => t.vence > hoy && t.vence <= en7), desp = L.filter((t) => t.vence > en7), ver = est.todas ? desp : desp.slice(0, 2);
  return { ...base, vencidas: L.filter((t) => t.vence < hoy).map(fila), grupos: [['Vence hoy', hoyL.length, hoyL.map(fila)], ['En siete días', sem.length, sem.map(fila)], ['Después', desp.length, ver.map(fila)]],
    resto: desp.length > ver.length ? (desp.length - ver.length === 1 ? 'Ver la restante' : `Ver las ${desp.length - ver.length} restantes`) : '' };
}

// ---------------- Tareas, computer (kit: fv.tareas_comp) ----------------
const GENTE = ['José Luis', 'Carlos', 'Daniel'];
const MEDIO = { presencial: 'visita', llamada: 'llamada', whatsapp: 'WhatsApp', correo: 'correo' };
/** 'hoy', 'ayer', 'hace 5 días', 'el 3 de noviembre'. */
export const haceCuanto = (s, hoy) => { const d = dias(s, hoy); return d === 0 ? 'hoy' : d === 1 ? 'ayer' : d > 1 && d <= 14 ? `hace ${d} días` : `el ${+s.slice(8, 10)} de ${MES[+s.slice(5, 7) - 1]}`; };
export const diaLargo = (s) => `${DIA[utc(s).getUTCDay()]} ${+s.slice(8, 10)}`;
export const parrafos = (s) => esc(String(s || '').trim()).replace(/\n+/g, '<br>');

// est: { persona: '' | name, estado: 'Por hacer' | 'Alta' | 'Vencidas' | 'Hechas', campana: '' | name, elegida: id | null | undefined (the first row) }
export function tareasComp(D, est = {}) {
  const hoy = D.hoy, yo = D.yo, mes = hoy.slice(0, 7), estado = est.estado || 'Por hacer', en7 = masDias(hoy, 7), hace7 = masDias(hoy, -7);
  // what Dirección asks; a follow-up of the CRM only when it is the one opened (from Inicio's folded list)
  const T = (D.tareas || []).filter((t) => (yo.admin || t.persona === yo.persona) && (t.tipo !== 'seguimiento' || t.id === est.elegida));
  const orden = (a, b) => (a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : a.id - b.id);
  const abiertas = (L) => L.filter((t) => t.estado !== 'hecha').sort(orden);
  const hechasDe = (L, m) => L.filter((t) => t.estado === 'hecha' && (t.hecha_fecha || '').slice(0, 7) === m).sort((a, b) => (a.hecha_fecha < b.hecha_fecha ? 1 : a.hecha_fecha > b.hecha_fecha ? -1 : b.id - a.id));
  // the band speaks of everything this person may see; the tabs and the list, of what the filters leave
  const ab = abiertas(T), venc = ab.filter((t) => t.vence < hoy), alta = ab.filter((t) => t.prioridad === 'Alta'), pronto = ab.filter((t) => t.vence >= hoy && t.vence <= en7), he = hechasDe(T, mes);
  const aTiempo = he.filter((t) => t.hecha_fecha <= t.vence).length, mesAntes = masDias(`${mes}-01`, -1).slice(0, 7), heAntes = hechasDe(T, mesAntes);
  const vencAntes = T.filter((t) => t.vence < hace7 && (t.estado !== 'hecha' || (t.hecha_fecha || '') > hace7)).length;
  const porLote = (L) => { const m = new Map(); for (const t of L) if (t.lote) m.set(t.lote, (m.get(t.lote) || 0) + 1); return [...m.entries()]; };
  const masLote = porLote(pronto).sort((a, b) => b[1] - a[1])[0], nMes = MES[+hoy.slice(5, 7) - 1], nAntes = MES[+mesAntes.slice(5, 7) - 1];
  const banda = [
    ['Por hacer', String(ab.length), (yo.admin ? GENTE.map((g) => [g, ab.filter((t) => t.persona === g).length]).filter((x) => x[1]).map(([g, n]) => `${g} ${n}`).join(' · ') + '.' : `Esta semana: ${ab.filter((t) => t.vence <= en7).length}.`) + (alta.length ? ` De prioridad alta: ${alta.length}.` : ''), null, null],
    ['Vencidas', String(venc.length), `La semana pasada: ${vencAntes}.` + (venc.length ? ` La más vieja: ${plural(dias(venc[0].vence, hoy), 'día', 'días')}.` : ''), null, venc.length ? 'r' : null],
    ['Vencen en siete días', String(pronto.length), masLote ? `${masLote[1] === 1 ? '1 es' : `${masLote[1]} son`} de la campaña ${esc(masLote[0])}.` : 'Ninguna es de una campaña.', null, null],
    [`Hechas a tiempo en ${nMes}`, he.length ? `${Math.round(aTiempo / he.length * 100)}%` : 'Ninguna', (he.length ? `${aTiempo} de ${he.length}.` : 'Todavía no se cierra ninguna este mes.') + (heAntes.length ? ` ${nAntes[0].toUpperCase()}${nAntes.slice(1)}: ${Math.round(heAntes.filter((t) => t.hecha_fecha <= t.vence).length / heAntes.length * 100)}%.` : ''), he.length ? Math.round(aTiempo / he.length * 100) : null, null]];
  const persona = yo.admin && GENTE.includes(est.persona) ? est.persona : '', deP = (L) => (persona ? L.filter((t) => t.persona === persona) : L);
  const lotes = porLote(abiertas(deP(T)).sort((a, b) => a.id - b.id)), campana = lotes.some(([l]) => l === est.campana) ? est.campana : '', deC = (L) => (campana ? L.filter((t) => t.lote === campana) : L);
  const V = deC(deP(T)), vAb = abiertas(V), vHe = hechasDe(V, mes);
  const lista = estado === 'Hechas' ? vHe : estado === 'Vencidas' ? vAb.filter((t) => t.vence < hoy) : estado === 'Alta' ? vAb.filter((t) => t.prioridad === 'Alta') : vAb;
  const cuando = (t) => { if (t.estado === 'hecha') return [`Hecha ${fechaCorta(t.hecha_fecha, hoy)}`, t.hecha_fecha <= t.vence ? 'g' : 'a']; const d = dias(hoy, t.vence); return d < 0 ? [`Vencida ${plural(-d, 'día', 'días')}`, 'r'] : d === 0 ? ['Hoy', 'a'] : [fechaCorta(t.vence, hoy), 'n']; };
  const elegida = est.elegida === undefined ? (lista[0] || {}).id : est.elegida, t = lista.find((x) => x.id === elegida) || null;
  let ficha = null;
  if (t) {
    const d = dias(hoy, t.vence), hecha = t.estado === 'hecha', c = t.cuenta ? (D.contactos || []).filter((x) => x.cuenta === t.cuenta).sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0] : null;
    const ultimo = c ? `Último contacto de ${esc(c.persona)} con ${esc(t.cuenta)}: ${haceCuanto(c.fecha, hoy)}${MEDIO[String(c.medio || '').toLowerCase()] ? `, ${MEDIO[String(c.medio).toLowerCase()]}` : ''}.${c.resultado ? ` &quot;${esc(corta(c.resultado, 140))}&quot;` : ''}` : '';
    ficha = { antes: esc([t.persona, t.lote, t.tipo === 'seguimiento' ? 'seguimiento del CRM' : `la pidió ${pidio(t.creada_por)}${t.creada ? ` el ${+t.creada.slice(8, 10)} ${MES[+t.creada.slice(5, 7) - 1].slice(0, 3)}` : ''}`].filter(Boolean).join(' · ')), titulo: esc(t.titulo), detalle: parrafos(t.detalle),
      aviso: hecha ? [t.hecha_fecha <= t.vence ? 'g' : 'a', t.hecha_fecha <= t.vence ? 'Hecha a tiempo' : 'Hecha tarde', `El ${diaLargo(t.hecha_fecha)}`, t.nota ? `Qué resultó: ${esc(t.nota)}` : '']
        : d < 0 ? ['r', 'Vencida', `Era para el ${diaLargo(t.vence)}`, ultimo] : d === 0 ? ['a', 'Vence hoy', `${diaLargo(t.vence)[0].toUpperCase()}${diaLargo(t.vence).slice(1)}`, ultimo] : ['n', 'Por hacer', `Para el ${diaLargo(t.vence)}${t.vence.slice(0, 7) !== mes ? ` de ${MES[+t.vence.slice(5, 7) - 1]}` : ''}`, ultimo],
      prioridad: t.prioridad || 'Normal', principal: hecha ? 'Reabrir' : 'Marcar hecha', notas: [], hilo: hiloTarea(D, t, est), admin: !!yo.admin, cuenta: !!t.cuenta && !hecha,
      cierre: est.cierre && !hecha ? { nota: esc(est.nota || ''), error: esc(est.error || '') } : null };
  }
  return { buzon: buzon(D), quien: quien(yo).etiqueta, banda,
    personas: yo.admin ? [['Todos', '', 'n'], ...GENTE.map((g) => [g, ab.filter((x) => x.persona === g).length, 'n'])] : [], persona: persona || 'Todos',
    estados: [['Por hacer', vAb.length, 'n'], ['Alta', vAb.filter((x) => x.prioridad === 'Alta').length, 'n'], ['Vencidas', vAb.filter((x) => x.vence < hoy).length, 'r'], ['Hechas', vHe.length, 'g']], estado,
    campanas: ['Todas las campañas', ...lotes.map(([l, n]) => `${esc(l)} · ${n}`)], campana: campana ? `${esc(campana)} · ${lotes.find(([l]) => l === campana)[1]}` : 'Todas las campañas',
    nota: estado === 'Hechas' ? 'La más reciente primero.' : 'Por fecha. La prioridad alta va marcada y tiene su filtro.',
    filas: lista.map((x) => { const [c, k] = cuando(x); return { k: x.id, cuando: c, tono: k, titulo: esc(x.titulo), quien: esc(x.persona), campana: esc(x.lote || ''), prioridad: x.prioridad || 'Normal', sel: !!t && x.id === t.id }; }), ficha };
}

// ---------------- A task, phone sheet (kit: fv.tarea_tel) ----------------
// est: { nota: what is typed under "Qué resultó", error }. Answers null when the task is not this person's to see.
export function tareaTel(D, id, est = {}) {
  const hoy = D.hoy, yo = D.yo, t = (D.tareas || []).find((x) => x.id === id && (yo.admin || x.persona === yo.persona));
  if (!t) return null;
  const d = dias(hoy, t.vence), hecha = t.estado === 'hecha', larga = (f) => { const n = DIA[utc(f).getUTCDay()]; return `${n[0].toUpperCase()}${n.slice(1)} ${+f.slice(8, 10)} ${MES[+f.slice(5, 7) - 1].slice(0, 3)}`; };
  return { antes: esc([yo.admin ? `Tarea de ${t.persona}` : t.tipo === 'seguimiento' ? 'Seguimiento del CRM' : `Tarea de ${pidio(t.creada_por)}`, t.lote].filter(Boolean).join(' · ')), titulo: esc(t.titulo), detalle: parrafos(t.detalle),
    cuando: [larga(t.vence), ...(hecha ? [`Hecha el ${diaLargo(t.hecha_fecha)}`, t.hecha_fecha <= t.vence ? 'g' : 'a'] : d < 0 ? [`Vencida hace ${plural(-d, 'día', 'días')}`, 'r'] : d === 0 ? ['Hoy', 'a'] : [`En ${plural(d, 'día', 'días')}`, d <= 3 ? 'a' : ''])],
    cuenta: esc(t.cuenta || ''), cuenta_corta: esc(corta(t.cuenta, 24)), pidio: t.tipo === 'seguimiento' ? 'Spark, de lo que dice el CRM' : `${pidio(t.creada_por)}${t.creada ? `, el ${+t.creada.slice(8, 10)} ${MES[+t.creada.slice(5, 7) - 1].slice(0, 3)}` : ''}`,
    prioridad: t.prioridad || 'Normal', admin: !!yo.admin, hecha, nota: hecha ? parrafos(t.nota) : esc(est.nota || ''), error: esc(est.error || ''), hilo: hiloTarea(D, t, est, true) };
}

// ---------------- Notes on a task or an account (migration 0029; kit: fl.notas_bloque) ----------------
// When a note was written, said the San Miguel way: "Hoy, 11:40", "Ayer, 18:05", "12 dic, 09:30".
const cuandoNota = (iso, hoy) => { const m = momento(iso), d = dias(m.dia, hoy); return `${d === 0 ? 'Hoy' : d === 1 ? 'Ayer' : `${+m.dia.slice(8, 10)} ${MES[+m.dia.slice(5, 7) - 1].slice(0, 3)}`}, ${m.hora}`; };
const filaNota = (n, hoy) => ({ quien: esc(n.persona || 'Spark'), cuando: cuandoNota(n.cuando, hoy), texto: esc(n.texto).replace(/\n/g, '<br>') });
/** The notes of a task, newest first, with the draft being written (est.borrador, kept by the shell). */
export function hiloTarea(D, t, est = {}, tel = false) {
  const k = String(t.id), N = (D.notas_tarea || []).filter((n) => n.tarea === t.id).sort((a, b) => (a.cuando < b.cuando ? 1 : -1));
  return { ruta: 'notas/tarea', k, titulo: 'Notas', filas: N.map((n) => filaNota(n, D.hoy)), valor: esc(((est.borrador || {})[`notas/tarea|${k}`]) || ''),
    placeholder: D.yo.admin && t.persona !== D.yo.persona ? `Escribe una nota para ${t.persona}` : 'Escribe una nota o pega tu respuesta', boton: 'Guardar nota', error: esc((est.errNota || {})[`notas/tarea|${k}`] || ''),
    vacio: '', tel };
}
// an account's key, as the worker writes it (calc.js norm)
const normN = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
/** The notes of an account, newest first. A note is not a CRM contact. */
export function hiloCuenta(D, cuenta, est = {}, tel = false) {
  const c = normN(cuenta), N = (D.notas_cuenta || []).filter((n) => n.clave === c).sort((a, b) => (a.cuando < b.cuando ? 1 : -1)).slice(0, 12);
  // the CRM's follow-ups of this account (tasks of type seguimiento whose account is this one, loosely: one name within the other)
  const segs = (D.tareas || []).filter((t) => t.tipo === 'seguimiento' && t.estado !== 'hecha' && t.cuenta && (D.yo.admin || t.persona === D.yo.persona)
    && (normN(t.cuenta).includes(c) || c.includes(normN(t.cuenta)))).sort((a, b) => (a.vence < b.vence ? -1 : 1))
    .map((t) => ({ k: String(t.id), titulo: esc(t.titulo), sub: esc([t.persona, fechaCorta(t.vence, D.hoy), t.lote].filter(Boolean).join(' · ')) }));
  // which of our wines it buys (12 months of Zoho order lines), what is on its list as the rep wrote it, and its visits to the winery
  const mismo = (x) => { const n = normN(x); return n === c || (n.length > 4 && c.length > 4 && (n.includes(c) || c.includes(n))); };
  const V = (D.vinos_cuenta || []).filter((v) => mismo(v.cliente)), porVino = new Map();
  for (const v of V) { const x = porVino.get(v.vino) || { b: 0, p: 0, u: '' }; x.b += Number(v.botellas) || 0; x.p += Number(v.pedidos) || 0; if (v.ultima > x.u) x.u = v.ultima; porVino.set(v.vino, x); }
  const vinos = [...porVino].sort((a, b) => b[1].b - a[1].b).slice(0, 8).map(([v, x]) => ({ vino: esc(v), cuanto: `${Math.round(x.b)} bot. · ${x.p === 1 ? '1 pedido' : `${x.p} pedidos`}`, cuando: fechaCorta(x.u, D.hoy) }));
  const reg = (D.cuentas || []).find((x) => x.clave === c) || {};
  const visitas = (D.contactos || []).filter((x) => mismo(x.cuenta) && /bodega/i.test(x.actividad || '')).map((x) => x.fecha).sort();
  const bodega = visitas.length ? `Vino a la bodega ${visitas.length === 1 ? 'una vez' : `${visitas.length} veces`}; la última, ${fechaCorta(visitas[visitas.length - 1], D.hoy)}.`
    : 'Todavía no viene a la bodega. Invítalos a una visita o a una capacitación.';
  const info = { vinos, vinosVacio: 'Spark todavía no tiene sus pedidos por vino.', carta: esc(reg.carta || ''), cartaVacio: 'Falta anotar qué vinos nuestros tienen en carta y por copa (Editar la cuenta).',
    bodega, bodegaTono: visitas.length ? 'g' : 'a' };
  // contact data found in the reps' mail, for someone to use or drop
  const CAMPO = { telefono: 'Teléfono', contacto: 'Contacto', email: 'Correo' };
  const hallado = (D.sugerencias_contacto || []).filter((x) => x.clave === c || mismo(x.cuenta)).map((x) => ({ k: String(x.id), campo: CAMPO[x.campo] || esc(x.campo), valor: esc(x.valor), fuente: esc(x.fuente) }));
  return { info, segs, hallado, ruta: 'notas/cuenta', k: esc(cuenta), titulo: 'Notas de la cuenta', filas: N.map((n) => filaNota(n, D.hoy)), valor: esc(((est.borrador || {})[`notas/cuenta|${cuenta}`]) || ''),
    placeholder: 'Una nota de la cuenta (no cuenta como contacto)', boton: 'Guardar nota', error: esc((est.errNota || {})[`notas/cuenta|${cuenta}`] || ''), vacio: '', tel };
}
