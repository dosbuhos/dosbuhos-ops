// Buzón on real data, in the shape the kit's screens take (kit/fv.js: buzon_tel, buzon_comp): the questions Dirección asks,
// the notes she writes, and what Spark itself points out. Pure; everything a person typed is escaped here.
import { esc, dias, plural, corta, MES, pidio, buzon, quien, cuando, momento, haceCuanto, RUTA_DE } from './vivo.js';
import { GENTE, sumar } from './num.js';
import { lunesDe } from '../regla.js';
import { urgentesEquipo, promos } from './inicio.js';

const min = (s) => s[0].toLowerCase() + s.slice(1), elDia = (d, hoy) => { const c = min(cuando(d, hoy)); return /^(hoy|ayer)$/.test(c) ? c : `el ${c}`; }, lista = (L) => (L.length <= 1 ? L.join('') : `${L.slice(0, -1).join(', ')} y ${L[L.length - 1]}`);
const visto = (x, hoy) => (x.vista ? `${cuando(momento(x.vista).dia, hoy)} a las ${momento(x.vista).hora}, en ${x.vista_en === 'teléfono' ? 'el teléfono' : 'la computadora'}` : 'Todavía no');

// Everything in one person's or the team's Buzón, as messages: { k, tipo: 'p' | 'n' | 'a', dia, para, abierta, ... }.
function mensajes(D, persona) {
  const hoy = D.hoy, yo = D.yo, de = (x) => !persona || x.para === persona || x.persona === persona;
  const P = (D.preguntas || []).filter(de).map((q) => ({ k: `p${q.id}`, tipo: 'p', dia: q.respondida || q.creada, para: q.para, abierta: !q.respondida, q }));
  const N = (D.notas || []).filter(de).map((n) => ({ k: `n${n.id}`, tipo: 'n', dia: momento(n.creada).dia, hora: momento(n.creada).hora, para: n.para, n }));
  // What Spark points out today: for Dirección, what needs her across the team; for a person, the notes on what to work on and what goes well.
  const A = yo.admin && !persona ? urgentesEquipo(D).map((u, i) => ({ k: `a${i}`, tipo: 'a', dia: hoy, para: (u.t.match(/^(José Luis|Carlos|Daniel)\b/) || [])[1] || (/sin dueño/.test(u.t) ? 'Sin dueño' : 'Equipo'), t: u.t, tc: u.tc || u.t.split(':')[0], s: u.s, ac: u.ac, ir: u.ir, tono: 'a' }))
    : (D.foco || []).filter((f) => f.tipo !== 'registrar' && (!persona || f.persona === persona)).sort((a, b) => a.orden - b.orden)
      .map((f, i) => ({ k: `a${i}`, tipo: 'a', dia: hoy, para: f.persona, t: esc(f.titulo), tc: esc(f.titulo), s: esc(f.detalle || ''), ac: 'Abrir', ir: RUTA_DE[f.vista] || '', tono: f.tipo === 'bien' ? 'g' : 'a' }));
  if (!yo.admin) for (const [n, t] of promos(D)) A.push({ k: `a${A.length}`, tipo: 'a', dia: hoy, para: yo.persona, t: `Promoción: ${n}`, tc: `Promoción: ${n}`, s: `${n} ${t}`, ac: 'Abrir', ir: '#/plan/estrategia', tono: 'n' });
  return [...P, ...N, ...A].sort((a, b) => (b.abierta || 0) - (a.abierta || 0) || (a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0));
}
const cuentas = (M) => [['Todo', M.length, 'n'], ['Preguntas', M.filter((m) => m.tipo === 'p').length, 'r'], ['Notas', M.filter((m) => m.tipo === 'n').length, 'n'], ['Avisos', M.filter((m) => m.tipo === 'a').length, 'a']];
const TIPO = { Preguntas: 'p', Notas: 'n', Avisos: 'a' };
const tonoNota = (t) => (/^bien\b/i.test(t) ? 'g' : 'n');

// ---------------- Buzón, phone (kit: fv.buzon_tel). est: { filtro, resp: { id: what is typed }, error: { id: text } } ----------------
export function buzonTel(D, est = {}) {
  const hoy = D.hoy, yo = D.yo, M = mensajes(D, yo.admin ? '' : yo.persona), ab = M.filter((m) => m.abierta), filtro = est.filtro || 'Todo', R = est.resp || {}, E = est.error || {};
  const fila = (m) => (m.tipo === 'p' ? (m.abierta ? [esc(corta(m.q.texto, 110)), esc(`Para ${m.para} · ${min(cuando(m.q.creada, hoy))}`), 'Sin responder', 'r', '']
      : [esc(corta(m.q.texto, 110)), esc(`${yo.admin ? `${m.para} respondió` : 'Respondiste'} ${elDia(m.q.respondida, hoy)}: ${corta(m.q.respuesta, 160)}`), 'Respondida', 'g', ''])
    : m.tipo === 'n' ? [esc(corta(m.n.texto, 200)), esc(yo.admin ? `Nota para ${m.para} · ${min(cuando(m.dia, hoy))}` : `Nota de ${pidio(m.n.creada_por)} · ${min(cuando(m.dia, hoy))}`), 'Nota', tonoNota(m.n.texto), '']
      : [m.t, `Aviso de Spark · hoy${yo.admin || !m.s ? '' : ''}`, 'Aviso', m.tono, m.ir]);
  const viejo = ab.length ? ab[ab.length - 1] : null;
  return { buzon: buzon(D), nueva: !!yo.admin,
    banda: yo.admin ? ['Sin responder', String(ab.length), ab.length ? `${lista([...new Set(ab.map((m) => m.para))])}. La más vieja, de ${min(cuando(viejo.q.creada, hoy))}.` : 'Todas tus preguntas tienen respuesta.', ab.length ? 'r' : null]
      : ['Por responder', String(ab.length), ab.length ? `${ab.length === 1 ? 'Pregunta' : 'Preguntas'} de ${pidio(ab[0].q.creada_por)}, de ${min(cuando(viejo.q.creada, hoy))}.` : 'Nada espera tu respuesta.', ab.length ? 'r' : null],
    abiertas: yo.admin ? [] : ab.map((m) => ({ k: String(m.q.id), de: esc(`Pregunta de ${pidio(m.q.creada_por)} · ${min(cuando(m.q.creada, hoy))}${m.q.fecha ? ` · para ${m.q.fecha < hoy ? 'antes' : min(cuando(m.q.fecha, hoy)).replace(/^(\d)/, 'el $1')}` : ''}`), texto: esc(m.q.texto), valor: esc(R[m.q.id] || ''), error: esc(E[m.q.id] || '') })),
    filtros: cuentas(M).map(([l, n, k]) => [l, n, k === 'a' ? 'n' : k]), filtro,
    filas: M.filter((m) => (filtro === 'Todo' || m.tipo === TIPO[filtro]) && (yo.admin || !m.abierta)).map(fila), vacio: filtro === 'Todo' ? 'Tu Buzón está vacío.' : `Sin ${filtro.toLowerCase()}.` };
}

// ---------------- Buzón, computer (kit: fv.buzon_comp). est: { persona, filtro, elegida: key, nota, resp, error, quitar } ----------------
export function buzonComp(D, est = {}) {
  const hoy = D.hoy, yo = D.yo, persona = yo.admin ? (GENTE.includes(est.persona) ? est.persona : '') : yo.persona, T = mensajes(D, persona), filtro = est.filtro || 'Todo';
  const M = T.filter((m) => filtro === 'Todo' || m.tipo === TIPO[filtro]), ab = T.filter((m) => m.abierta), A = T.filter((m) => m.tipo === 'a'), N = T.filter((m) => m.tipo === 'n');
  const el = M.find((m) => m.k === est.elegida) || (est.elegida === null ? null : M[0]) || null;
  const fila = (m) => ({ k: m.k, cuando: cuando(m.dia, hoy), quien: esc(yo.admin ? m.para : m.tipo === 'a' ? 'Spark' : pidio((m.q || m.n).creada_por)), sel: !!el && el.k === m.k,
    texto: m.tipo === 'a' ? m.t : esc(corta((m.q || m.n).texto, 110)), que: m.tipo === 'p' ? (yo.admin ? 'Pregunta tuya' : 'Pregunta') : m.tipo === 'n' ? (yo.admin ? 'Nota tuya' : 'Nota') : 'Aviso de Spark',
    tag: m.tipo === 'p' ? (m.abierta ? (yo.admin ? 'Sin responder' : 'Por responder') : 'Respondida') : m.tipo === 'n' ? 'Nota' : 'Aviso', tono: m.tipo === 'p' ? (m.abierta ? 'r' : 'g') : m.tipo === 'n' ? tonoNota(m.n.texto) : m.tono });
  // the average days a question waits for its answer, among those answered in a month
  const tarda = (mes) => { const L = (D.preguntas || []).filter((q) => q.respondida && q.respondida.slice(0, 7) === mes && (!persona || q.para === persona)); return L.length ? String(Math.round(sumar(L, (q) => dias(q.creada, q.respondida)) / L.length * 10) / 10) : null; };      // 3, or 2.5: no ".0"
  const mes = hoy.slice(0, 7), ant = (() => { const d = new Date(Date.UTC(+hoy.slice(0, 4), +hoy.slice(5, 7) - 2, 1)); return d.toISOString().slice(0, 7); })(), tM = tarda(mes), tA = tarda(ant), lun = lunesDe(hoy);
  const sem = N.filter((m) => m.dia >= lun), porP = GENTE.map((p) => [p, sem.filter((m) => m.para === p).length]).filter(([, n]) => n);
  const banda = yo.admin ? [
    ['Preguntas sin responder', String(ab.length), ab.length ? esc(`${ab[0].para}, desde ${elDia(ab[0].q.creada, hoy)}: ${corta(ab[0].q.texto, 60)}`) : 'Todas tienen respuesta.', ab.length ? 'r' : null],
    ['Avisos de hoy', String(A.length), A.length > 2 ? `${A[0].tc || A[0].t}, ${A[1].tc || A[1].t} y ${A.length - 2} más.` : A.length ? `${lista(A.map((m) => m.tc || m.t))}.` : 'Nada que señalar.', A.length ? 'a' : null],
    ['Respuesta a tus preguntas', tM ? `${tM} ${tM === '1' ? 'día' : 'días'}` : 'Sin datos', `Promedio de ${MES[+mes.slice(5, 7) - 1]}.${tA ? ` ${MES[+ant.slice(5, 7) - 1][0].toUpperCase()}${MES[+ant.slice(5, 7) - 1].slice(1)}: ${tA}.` : ''}`, null],
    ['Notas que escribiste', String(sem.length), `Esta semana.${porP.length ? ` ${porP.map(([p, n]) => `${n} para ${p}`).join(' y ')}.` : ''}`, null]]
    : [['Por responder', String(ab.length), ab.length ? `${ab.length === 1 ? 'Pregunta' : 'Preguntas'} de ${esc(pidio(ab[0].q.creada_por))}, de ${min(cuando(ab[ab.length - 1].q.creada, hoy))}.` : 'Nada espera tu respuesta.', ab.length ? 'r' : null],
      ['Avisos de hoy', String(A.length), A.length ? 'Lo que Spark te señala para trabajar.' : 'Nada que señalar.', A.length ? 'a' : null],
      ['Notas de Dirección', String(N.length), N.length ? `La última, de ${min(cuando(N[0].dia, hoy))}.` : 'Ninguna todavía.', null]];
  let ficha = null;
  if (el) { const nota = yo.admin && el.para && GENTE.includes(el.para) ? { valor: esc(est.nota || ''), error: esc(est.errorNota || '') } : null, todo = yo.admin && !persona && GENTE.includes(el.para) ? `Ver todo lo de ${el.para}` : '', quita = est.quitar === el.k;
    if (el.tipo === 'p') { const q = el.q, d = dias(q.creada, hoy), plazo = q.fecha ? `Para ${q.fecha === hoy ? 'hoy' : q.fecha < hoy ? `el ${+q.fecha.slice(8)} de ${MES[+q.fecha.slice(5, 7) - 1]}, ya pasó` : `el ${+q.fecha.slice(8)} de ${MES[+q.fecha.slice(5, 7) - 1]}`}. ` : '';
      ficha = { antes: esc(yo.admin ? `Pregunta para ${q.para} · ${min(cuando(q.creada, hoy))}` : `Pregunta de ${pidio(q.creada_por)} · ${min(cuando(q.creada, hoy))}`), titulo: el.abierta ? (yo.admin ? 'Sin responder' : 'Por responder') : 'Respondida',
        sub: el.abierta ? `${plazo}${d ? `Sin respuesta desde hace ${plural(d, 'día', 'días')}.` : 'Es de hoy.'}` : `Respondida ${elDia(q.respondida, hoy)}.`,
        bloque: [el.abierta ? 'r' : 'n', yo.admin ? 'Tu pregunta' : 'La pregunta', esc(q.texto)], respuesta: el.abierta ? null : ['g', yo.admin ? `Respuesta de ${esc(q.para)}` : 'Tu respuesta', esc(q.respuesta).replace(/\n+/g, '<br>')],
        secs: yo.admin ? (el.abierta ? ['Cambiar la pregunta'] : ['Reabrir']) : [], principal: yo.admin && el.abierta ? ['Recordarle por WhatsApp', 'wa'] : null,
        datos: yo.admin ? [['La vio', visto(q, hoy)], ...(el.abierta ? [['Cuenta en', 'Revisión del lunes: preguntas sin responder']] : [])] : [],
        nota, responder: !yo.admin && el.abierta ? { valor: esc((est.resp || {})[q.id] || ''), error: esc((est.error || {})[q.id] || '') } : null, enlaces: [todo, yo.admin ? (quita ? 'Toca otra vez para quitarla' : 'Quitar la pregunta') : ''] };
    } else if (el.tipo === 'n') { const n = el.n;
      ficha = { antes: esc(yo.admin ? `Nota para ${n.para} · ${min(cuando(el.dia, hoy))}, ${el.hora}` : `Nota de ${pidio(n.creada_por)} · ${min(cuando(el.dia, hoy))}, ${el.hora}`), titulo: 'Nota', sub: yo.admin ? (n.vista ? 'Ya la vio.' : 'Todavía no la ve.') : '',
        bloque: [tonoNota(n.texto), yo.admin ? 'Tu nota' : 'Te escribió', esc(n.texto).replace(/\n+/g, '<br>')], respuesta: null, secs: [], principal: null, datos: yo.admin ? [['La vio', visto(n, hoy)]] : [],
        nota, responder: null, enlaces: [todo, yo.admin ? (quita ? 'Toca otra vez para quitarla' : 'Quitar la nota') : ''] };
    } else ficha = { antes: 'Aviso de Spark · hoy', titulo: 'Aviso', sub: '', bloque: [el.tono, esc(yo.admin ? el.para : 'Spark te señala'), el.t + (el.s ? `<br><span style="font-weight: 400;">${el.s}</span>` : '')], respuesta: null,
      secs: el.ir ? [el.ac] : [], principal: null, datos: [], nota, responder: null, enlaces: [todo, ''] }; }
  return { titulo: 'Buzón', buzon: buzon(D), quien: quien(yo).etiqueta, banda, nueva: !!yo.admin, personas: yo.admin ? ['Equipo', ...GENTE] : [], persona: persona && yo.admin ? persona : 'Equipo',
    filtros: cuentas(T), filtro, nota: 'Lo que falta por responder primero; después, lo más reciente.', cabeza: yo.admin ? 'De quién o para quién' : 'De quién',
    vacio: filtro === 'Todo' ? 'El Buzón está vacío.' : `Sin ${filtro.toLowerCase()}.`, filas: M.map(fila), ficha, elegida: el ? el.k : '', ir: el && el.tipo === 'a' ? el.ir : '', para: el ? el.para : '',
    wa: el && el.tipo === 'p' ? `Tienes una pregunta en Spark: "${el.q.texto}" Respóndela en apps.dosbuhos.com/spark` : '' };
}
