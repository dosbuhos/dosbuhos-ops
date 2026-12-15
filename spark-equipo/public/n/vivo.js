// The live side of the new app: what /api/data answers, read once, and for each screen that is wired the function that
// turns that answer into what the kit's screen takes (diseno/kit/fv.py). The functions are pure and tested without a
// browser (test/vivo.test.js). Everything a person typed is escaped here: the kit places text as it gets it.
let pedido = null;
/** The model of today's API (GET /api/data), asked for once. `otra` asks again. */
export async function datos(otra) {
  if (!pedido || otra) pedido = fetch(new URL('../api/data', import.meta.url), { cache: 'no-store' }).then(async (r) => { if (!r.ok) throw Object.assign(new Error(`api ${r.status}`), { status: r.status }); return r.json(); });
  try { return await pedido; } catch (e) { pedido = null; throw e; }
}

export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DIA3 = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// dates are 'YYYY-MM-DD' and are days, not moments: all the arithmetic is in UTC so no time zone moves one
const utc = (s) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));
export const masDias = (s, n) => new Date(utc(s).getTime() + n * 864e5).toISOString().slice(0, 10);
export const dias = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const plural = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);
/** 'Vie 18' while the date is near, '12 ene' once it is more than two weeks away. */
export const fechaCorta = (s, hoy) => (Math.abs(dias(hoy, s)) <= 14 ? `${DIA3[utc(s).getUTCDay()]} ${+s.slice(8, 10)}` : `${+s.slice(8, 10)} ${MES[+s.slice(5, 7) - 1].slice(0, 3)}`);
/** A long text cut at a word, for a line of a list. */
export const corta = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '').replace(/[.,;:]$/, '') + '…'; };

/** Who is signed in, as the top bar says it, and which of the two apps they walk. */
export const quien = (yo) => ({ rol: yo.admin ? 'dir' : 'rep', etiqueta: yo.dueno ? 'Eric · Dirección' : yo.admin ? `${yo.persona || yo.nombre} · Dirección` : (yo.persona || yo.nombre) });
/** The number on the bell: Eric's questions still open for this person (all of them for Dirección). */
export const buzon = (D) => (D.preguntas || []).filter((p) => !p.respuesta && (D.yo.admin || p.para === D.yo.persona)).length;

// ---------------- Tareas, phone (kit: fv.tareas_tel) ----------------
// est: { filtro: 'Por hacer' | 'Alta' | 'Vencidas' | 'Hechas', todas: show every task of "Después" }
export function tareasTel(D, est = {}) {
  const hoy = D.hoy, yo = D.yo, filtro = est.filtro || 'Por hacer', mes = hoy.slice(0, 7);
  const T = (D.tareas || []).filter((t) => yo.admin || t.persona === yo.persona);
  const orden = (a, b) => (a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : a.id - b.id);
  const ab = T.filter((t) => t.estado !== 'hecha').sort(orden), alta = ab.filter((t) => t.prioridad === 'Alta'), venc = ab.filter((t) => t.vence < hoy);
  const hechas = T.filter((t) => t.estado === 'hecha' && (t.hecha_fecha || '').slice(0, 7) === mes).sort((a, b) => (a.hecha_fecha < b.hecha_fecha ? 1 : a.hecha_fecha > b.hecha_fecha ? -1 : b.id - a.id));
  const aTiempo = hechas.filter((t) => t.hecha_fecha <= t.vence).length, hace7 = masDias(hoy, -7);
  const vencAntes = T.filter((t) => t.vence < hace7 && (t.estado !== 'hecha' || (t.hecha_fecha || '') > hace7)).length;
  const de = (t) => (yo.admin ? t.persona : `De ${t.creada_por || 'Dirección'}`);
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
