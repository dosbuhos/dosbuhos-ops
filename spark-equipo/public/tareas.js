// Spark CRM: tasks. Dirección or the commercial manager hands one person a concrete task with a due date (book a visit,
// call a client who stopped buying); the person closes it with a note of what came out of it. Everyone sees their own;
// admins see the team, with how many are late and how many were done on time.
import { h, pill, chips, dia, S, formulario, enviar, datos, registrar } from './app.js';

const D = () => datos();
const dDias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const plural = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);
const GENTE = ['José Luis', 'Carlos', 'Daniel'];

function estado(t, hoy) {
  if (t.estado === 'hecha') return t.hecha_fecha <= t.vence ? ['Hecha a tiempo', 'ok'] : ['Hecha tarde', 'warn'];
  const d = dDias(hoy, t.vence);
  return d < 0 ? [`Vencida · ${plural(-d, 'día', 'días')}`, 'bad'] : d === 0 ? ['Vence hoy', 'warn'] : d <= 3 ? [`En ${plural(d, 'día', 'días')}`, 'warn'] : [dia(t.vence), 'mute'];
}
// How one person is doing: open, late, and the share of closed tasks that were closed by their due date.
export function resumenTareas(p) {
  const d = D(), T = (d.tareas || []).filter((t) => t.persona === p), ab = T.filter((t) => t.estado !== 'hecha'), he = T.filter((t) => t.estado === 'hecha');
  const venc = ab.filter((t) => t.vence < d.hoy), aTiempo = he.filter((t) => t.hecha_fecha <= t.vence).length;
  return { total: T.length, abiertas: ab.length, vencidas: venc.length, hechas: he.length, pc: he.length ? Math.round(aTiempo / he.length * 100) : null };
}
// For Inicio: this person's tasks that are late or due within three days.
export function urgenteTareas(p) {
  const d = D(), L = (d.tareas || []).filter((t) => t.persona === p && t.estado !== 'hecha' && dDias(d.hoy, t.vence) <= 3), venc = L.filter((t) => t.vence < d.hoy);
  if (!L.length) return null;
  return venc.length ? { k: 'bad', t: plural(venc.length, 'tarea vencida', 'tareas vencidas'), d: venc.slice(0, 2).map((t) => t.titulo).join(' · '), vista: 'tareas' }
    : { k: 'warn', t: L.length === 1 ? 'Una tarea vence en estos días' : `${L.length} tareas vencen en estos días`, d: L.slice(0, 2).map((t) => `${dia(t.vence)}: ${t.titulo}`).join(' · '), vista: 'tareas' };
}

function tareas() {
  const d = D(), yo = d.yo, hoy = d.hoy, T = d.tareas || [];
  const gente = yo.admin ? GENTE.filter((g) => T.some((t) => t.persona === g)) : [];
  if (S.tarP === undefined || (S.tarP && !gente.includes(S.tarP))) S.tarP = yo.persona && gente.includes(yo.persona) ? yo.persona : '';
  const lotes = [...new Set(T.map((t) => t.lote).filter(Boolean))];
  if (S.tarL && !lotes.includes(S.tarL)) S.tarL = '';
  const campos = (t) => [{ k: 'persona', t: 'De quién es', tipo: 'select', ops: GENTE, v: t.persona || S.tarP || GENTE[0], mitad: true }, { k: 'vence', t: 'Para cuándo', tipo: 'date', v: t.vence || '', req: true, mitad: true },
    { k: 'titulo', t: 'Tarea', tipo: 'textarea', v: t.titulo || '', req: true, ph: 'Qué tiene que pasar. Por ejemplo: agendar la visita del comprador a la bodega' },
    { k: 'cuenta', t: 'Cliente (si aplica)', v: t.cuenta || '', lista: [...new Set((d.seguimiento || []).map((r) => r.cuenta))].sort() },
    { k: 'detalle', t: 'Cómo o por qué', tipo: 'textarea', v: t.detalle || '', ph: 'El contexto que necesita para hacerla bien' },
    { k: 'lote', t: 'Campaña (opcional)', v: t.lote || S.tarL || '', lista: lotes, ph: 'Por ejemplo: Reconectar clientes' }];
  const editar = (t) => formulario(t ? 'Cambiar tarea' : 'Nueva tarea', campos(t || {}), (v) => enviar('api/admin/tareas', { ...v, id: t ? t.id : undefined }));
  const cerrar = (t) => formulario('Marcar como hecha', [{ k: 'nota', t: 'Qué resultó', tipo: 'textarea', req: true, ph: 'Por ejemplo: visita agendada para el 14 de enero con el gerente de A y B' }], (v) => enviar('api/tareas/hecha', { id: t.id, ...v }), t.titulo, 'Marcar hecha');
  const puede = (t) => yo.admin || t.persona === yo.persona;
  // Each task is its own card: a round check on the left (tap = mark done, which asks what came of it), the task in bold,
  // client and person as small labels, the due date on the right, and the details folded so a long list stays scannable.
  const fila = (t) => { const [e, k] = estado(t, hoy), abierta = t.estado !== 'hecha';
    const marca = puede(t) ? h('button', { class: 'tk-chk', 'aria-label': abierta ? 'Marcar hecha: ' + t.titulo : 'Reabrir: ' + t.titulo, title: abierta ? 'Marcar hecha' : 'Reabrir',
      onclick: () => (abierta ? cerrar(t) : enviar('api/tareas/hecha', { id: t.id, deshacer: true })) }, abierta ? '' : '✓') : h('span', { class: 'tk-chk off', 'aria-hidden': 'true' }, abierta ? '' : '✓');
    const etiquetas = [t.cuenta ? h('span', { class: 'tk-tag' }, t.cuenta) : null, S.tarP || !yo.admin ? null : h('span', { class: 'tk-tag who' }, t.persona), t.lote && !S.tarL ? h('span', { class: 'tk-tag lote' }, t.lote) : null].filter(Boolean);
    return h('li', { class: 'tk ' + (abierta ? k : 'hecho') },
      marca,
      h('div', { class: 'tk-b' },
        h('div', { class: 'tk-h' }, h('span', { class: 't' }, t.titulo), h('span', { class: 'tk-f' }, h('b', {}, dia(t.vence)), abierta && k !== 'mute' ? pill(e, k) : null)),
        etiquetas.length ? h('div', { class: 'tk-tags' }, etiquetas) : null,
        !abierta ? h('p', { class: 'tk-nota' }, `Hecha el ${dia(t.hecha_fecha)}: ${t.nota}`) : null,
        t.detalle ? (t.detalle.length > 140 ? h('details', { class: 'tk-d' }, h('summary', {}, t.detalle.slice(0, 120).replace(/\s+\S*$/, '') + '…'), h('p', {}, t.detalle)) : h('p', { class: 'tk-d1' }, t.detalle)) : null,
        h('div', { class: 'acc' }, puede(t) && abierta && t.cuenta ? h('button', { class: 'btn sm', onclick: () => registrar({ cuenta: t.cuenta, persona: t.persona }) }, 'Registrar contacto') : null,
          puede(t) && abierta ? h('button', { class: 'btn sm sec', onclick: () => cerrar(t) }, 'Marcar hecha') : null,
          yo.admin ? h('details', { class: 'pl-ed' }, h('summary', {}, 'Editar'), h('div', { class: 'acc' }, h('button', { class: 'linkb note', onclick: () => editar(t) }, 'Cambiar'),
            h('button', { class: 'linkb note', onclick: () => { if (confirm('¿Quitar esta tarea?')) enviar('api/admin/tareas', { borrar: t.id }); } }, 'Quitar'))) : null))); };
  const L = T.filter((t) => (!S.tarP || t.persona === S.tarP) && (!S.tarL || t.lote === S.tarL)), ab = L.filter((t) => t.estado !== 'hecha'), he = L.filter((t) => t.estado === 'hecha');
  const venc = ab.filter((t) => t.vence < hoy), sem = ab.filter((t) => t.vence >= hoy && dDias(hoy, t.vence) <= 7), resto = ab.filter((t) => dDias(hoy, t.vence) > 7);
  const aTiempo = he.filter((t) => t.hecha_fecha <= t.vence).length;
  const lista = (G) => h('ul', { class: 'tks' }, G.map(fila));
  const grupo = (t, G, k) => (G.length ? h('section', { class: 'tkg' + (k ? ' ' + k : '') }, h('h2', {}, t, h('span', { class: 'note' }, plural(G.length, 'tarea', 'tareas'))), lista(G)) : null);
  const cifra = (t, v, sub, k) => h('div', { class: 'tit ' + k }, h('span', { class: 'tt' }, t), h('b', {}, v), h('span', { class: 'ts' }, sub));
  return h('div', {},
    h('p', { class: 'note' }, yo.admin ? 'Tareas concretas con fecha para cada persona. Cada quien las cierra con lo que resultó; aquí se ve quién va al día.'
      : 'Lo que te toca hacer, con fecha. Al terminar cada una, márcala como hecha y escribe qué resultó. Si es de un cliente, registra también el contacto.'),
    L.length ? h('div', { class: 'titular plt' },
      cifra('Vencidas', String(venc.length), venc.length ? 'la más vieja, del ' + dia(venc[0].vence) : 'nada vencido', venc.length ? 'bad' : 'ok'),
      cifra('En siete días', String(sem.length), sem.length ? 'la primera, el ' + dia(sem[0].vence) : 'nada esta semana', sem.length ? 'warn' : ''),
      cifra('Hechas', `${he.length} de ${L.length}`, he.length ? `${Math.round(aTiempo / he.length * 100)}% a tiempo` : 'todavía ninguna', he.length && !venc.length ? 'ok' : '')) : null,
    h('div', { class: 'toolbar plb' }, gente.length > 1 ? chips([['', 'Todos'], ...gente.map((g) => { const r = resumenTareas(g); return [g, `${g} · ${r.hechas}/${r.total}`]; })], S.tarP, (v) => { S.tarP = v; }) : h('span', {}),
      yo.admin ? h('button', { class: 'btn sm sec', onclick: () => editar() }, 'Agregar', h('span', { class: 'dsk' }, ' tarea')) : null),
    lotes.length > 1 ? h('div', { class: 'toolbar tk-lotes' }, chips([['', 'Todas las campañas'], ...lotes.map((x) => [x, x])], S.tarL || '', (v) => { S.tarL = v; })) : null,
    L.length ? null : h('p', { class: 'note' }, 'No hay tareas.'),
    grupo('Vencidas', venc, 'bad'), grupo('Vencen en siete días', sem, 'warn'), grupo('Después', resto),
    he.length ? h('details', { class: 'tkg plh' }, h('summary', {}, `Hechas (${he.length})`), lista(he)) : null);
}

export const TAREAS_VISTAS = { tareas };
