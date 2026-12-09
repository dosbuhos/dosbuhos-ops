// Spark CRM: leads that came in through Pulso (Tito's chats and the bodega@ inbox) about wine, wholesale or the club.
// Whoever hands out tasks turns each into a task for a rep; the lead then shows whose task it is and how it ended, and
// Pulso keeps the same history. "No aplica" closes it in Pulso.
import { h, pill, dia, S, formulario, enviar, datos } from './app.js';

const GENTE = ['José Luis', 'Carlos', 'Daniel'];
const PULSO = 'https://apps.dosbuhos.com/reservaciones/#c/30/conv/';
const dias = (ms) => Math.max(0, Math.floor((Date.now() - ms) / 864e5));
const hace = (ms) => { const d = dias(ms); return d === 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };
const CANAL = { chat: 'Chat', correo: 'Correo', manual: 'A mano' };
const pesos = (n) => '$' + Math.round(n).toLocaleString('es-MX');
const sumar = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

function leads() {
  const d = datos(), L = d.leads || [], T = d.tareas || [];
  const tareaDe = (id) => T.filter((t) => t.lead === id).sort((a, b) => (a.estado === 'hecha') - (b.estado === 'hecha') || b.id - a.id)[0];
  const tarea = (l) => formulario('Tarea para este lead', [
    { k: 'persona', t: 'De quién es', tipo: 'select', ops: GENTE, v: GENTE[0], mitad: true },
    { k: 'vence', t: 'Para cuándo', tipo: 'date', v: sumar(d.hoy, 2), req: true, mitad: true },
    { k: 'titulo', t: 'Tarea', tipo: 'textarea', v: l.motivo || `Contactar a ${l.nombre || 'este cliente'}`, req: true },
    { k: 'detalle', t: 'Cómo o por qué', tipo: 'textarea', v: [l.pregunta, l.contacto ? `Contacto: ${l.contacto}` : '', `Llegó por ${(CANAL[l.canal] || l.canal).toLowerCase()}${l.fuente && l.canal === 'chat' ? ` (${l.fuente})` : ''}.`].filter(Boolean).join('\n') },
    { k: 'cuenta', t: 'Cliente (si aplica)', v: l.nombre || '' }],
    (v) => enviar('api/admin/tareas', { ...v, lote: 'Leads', lead: l.id }), l.nombre || l.contacto || '', 'Crear tarea');
  const noAplica = (l) => formulario('No aplica para ventas', [{ k: 'nota', t: 'Por qué (opcional)', tipo: 'textarea', ph: 'Por ejemplo: ya le contestó Diana, o es un proveedor' }],
    (v) => enviar('api/admin/leads', { id: l.id, accion: 'descartar', ...v }), l.nombre || l.contacto || '', 'Cerrar lead');
  const fila = (l) => {
    const t = tareaDe(l.id), venc = t && t.estado !== 'hecha' && t.vence < d.hoy;
    const estado = !t ? pill('Sin tarea', dias(l.actualizada) >= 2 ? 'bad' : 'warn')
      : t.estado === 'hecha' ? pill(`Hecha por ${t.persona}`, 'ok') : pill(`${t.persona} · ${venc ? 'vencida' : 'para el ' + dia(t.vence)}`, venc ? 'bad' : 'mute');
    return h('li', { class: 'plr' },
      h('div', { class: 'pl-f' }, h('b', {}, hace(l.actualizada)), estado),
      h('div', { class: 'pl-t' },
        h('span', { class: 't' }, l.nombre || l.contacto || 'Sin nombre'),
        l.pregunta ? h('span', { class: 'l2' }, l.pregunta) : null,
        l.motivo ? h('span', { class: 'l2' }, 'Qué hacer: ' + l.motivo) : null,
        h('span', { class: 'l2 note' }, [CANAL[l.canal] || l.canal, l.contacto, l.valor ? `valor estimado ${pesos(l.valor)}` : ''].filter(Boolean).join(' · ')),
        t && t.estado === 'hecha' ? h('span', { class: 'l2' }, `Resultado (${dia(t.hecha_fecha)}): ${t.nota}`) : null),
      h('div', { class: 'acc' },
        t ? null : h('button', { class: 'btn sm', onclick: () => tarea(l) }, 'Hacer tarea'),
        h('a', { class: 'btn sm sec', href: PULSO + encodeURIComponent(l.id), target: '_blank', rel: 'noopener' }, 'Ver la conversación'),
        h('button', { class: 'linkb note sm', onclick: () => noAplica(l) }, 'No aplica')));
  };
  const sin = L.filter((l) => !tareaDe(l.id)), con = L.filter((l) => tareaDe(l.id));
  const grupo = (t, G, k) => (G.length ? h('section', { class: 'card plg' + (k ? ' ' + k : '') }, h('div', { class: 'name' }, t, h('span', { class: 'note' }, G.length === 1 ? '1 lead' : `${G.length} leads`)), h('ul', { class: 'rows plan sinq' }, G.map(fila))) : null);
  return h('div', {},
    h('p', { class: 'note' }, 'Lo que llega por chat (Tito) y por correo sobre vino, mayoreo o el club. Hazle una tarea a quien le toca; cuando la marque hecha, el resultado queda aquí y en Pulso.'),
    L.length ? null : h('p', { class: 'note' }, 'No hay leads abiertos.'),
    grupo('Sin tarea', sin, sin.length ? 'warn' : ''), grupo('Con tarea', con));
}

export const LEADS_VISTAS = { leads };
