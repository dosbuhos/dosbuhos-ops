// Every form of the live app, as data. Each one: `lugar` (the place where it opens on the computer, in the card's spot),
// `inicial(D, ctx)` its starting values, `arma(D, ctx, v)` what it shows now (some fields depend on others), `guarda(v, D, ctx)`
// the route and the body it saves with, and `valida` when a field alone cannot say what is wrong. ctx.arg: what was open
// when the form was called (a task, a question). `marco` and `muestra`: its frame of the canvas and the values drawn there,
// for the test that says the form is its frame.
import { GENTE } from './num.js';
import { camposFecha, fechaDe, pickDe, cuandos } from './forma.js';
import { corta, pidio } from './vivo.js';

const tareaDe = (D, ctx) => (D.tareas || []).find((t) => t.id === Number(ctx.arg)) || null, preguntaDe = (D, ctx) => (D.preguntas || []).find((q) => `p${q.id}` === ctx.arg) || null;
const cuentasDe = (D) => [...new Set([...(D.seguimiento || []).map((r) => r.cuenta), ...(D.clientes || []).map((c) => c.cliente)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
const camposTarea = (D, v) => [{ k: 'persona', tipo: 'seg', t: 'De quién es', ops: GENTE }, ...camposFecha(D.hoy, v, 'cuando', 'Para cuándo'),
  { k: 'titulo', tipo: 'area', t: 'Tarea', ph: 'Qué tiene que pasar. Por ejemplo: agendar la visita del comprador a la bodega' },
  { k: 'cuenta', tipo: 'buscar', t: 'Cliente', ph: 'Buscar la cuenta', opc: true, lista: cuentasDe(D) }, { k: 'detalle', tipo: 'area', t: 'Cómo o por qué', ph: 'El contexto que necesita para hacerla bien', opc: true },
  { k: 'prioridad', tipo: 'seg', t: 'Prioridad', ops: ['Alta', 'Normal', 'Baja'] }, { k: 'lote', tipo: 'texto', t: 'Campaña', ph: 'Por ejemplo: Reconectar clientes', opc: true }];
const cuerpoTarea = (v, D) => ({ persona: v.persona, vence: fechaDe(D.hoy, v.cuando, v.cuando_f), titulo: v.titulo.trim(), cuenta: v.cuenta.trim(), detalle: v.detalle.trim(), lote: v.lote.trim(), prioridad: v.prioridad });
const falta = (D, v, k) => (v[k] === 'Otra fecha' && !v[`${k}_f`] ? { [`${k}_f`]: 'Elige la fecha.' } : null);

export const FORMAS = {
  // ---------------- Tareas (only Dirección hands them out) ----------------
  tarea: { lugar: '#/tareas', admin: true, marco: 'e_p_f_tarea', muestra: { persona: 'José Luis', cuando: 'Viernes 18', titulo: 'Enviar cotización a Casa Olmo', cuenta: 'Casa Olmo', detalle: '', prioridad: 'Normal', lote: '' },
    inicial: (D, ctx) => ({ persona: ctx.persona || GENTE[0], cuando: cuandos(D.hoy)[1][0], cuando_f: '', titulo: ctx.titulo || '', cuenta: ctx.cuenta || '', detalle: ctx.detalle || '', prioridad: 'Normal', lote: ctx.lote || '' }),
    arma: (D, ctx, v) => ({ antes: 'Nueva', titulo: 'Tarea para alguien del equipo', principal: 'Crear tarea', nota: 'Le llega a su Inicio.', bajo: 40, campos: camposTarea(D, v) }),
    valida: (v, D) => falta(D, v, 'cuando'), guarda: (v, D) => ['admin/tareas', cuerpoTarea(v, D)] },
  editar: { lugar: '#/tareas', admin: true,
    inicial: (D, ctx) => { const t = tareaDe(D, ctx) || {}; return { persona: t.persona || GENTE[0], cuando: pickDe(D.hoy, t.vence), cuando_f: t.vence || '', titulo: t.titulo || '', cuenta: t.cuenta || '', detalle: t.detalle || '', prioridad: t.prioridad || 'Normal', lote: t.lote || '' }; },
    arma: (D, ctx, v) => ({ antes: 'Tarea', titulo: 'Editar tarea', principal: 'Guardar', bajo: 40, campos: camposTarea(D, v) }),
    valida: (v, D) => falta(D, v, 'cuando'), guarda: (v, D, ctx) => ['admin/tareas', { ...cuerpoTarea(v, D), id: Number(ctx.arg) }] },
  fecha: { lugar: '#/tareas', admin: true,
    inicial: (D, ctx) => { const t = tareaDe(D, ctx) || {}; return { cuando: pickDe(D.hoy, t.vence), cuando_f: t.vence || '' }; },
    arma: (D, ctx, v) => { const t = tareaDe(D, ctx) || {}; return { antes: 'Cambiar fecha', titulo: corta(t.titulo || 'Tarea', 60).replace(/[<>&"]/g, ''), sub: `De ${t.persona || ''}`, principal: 'Guardar', bajo: 260, campos: camposFecha(D.hoy, v, 'cuando', 'Para cuándo') }; },
    valida: (v, D) => falta(D, v, 'cuando'),
    guarda: (v, D, ctx) => { const t = tareaDe(D, ctx); return ['admin/tareas', { id: t.id, persona: t.persona, titulo: t.titulo, cuenta: t.cuenta || '', detalle: t.detalle || '', lote: t.lote || '', vence: fechaDe(D.hoy, v.cuando, v.cuando_f) }]; } },
  // ---------------- Buzón ----------------
  pregunta: { lugar: '#/buzon', admin: true, marco: 'e_p_f_pregunta', muestra: { para: 'Carlos', texto: '', cuando: 'Viernes 18' },
    inicial: (D, ctx) => ({ para: GENTE.includes(ctx.persona) ? ctx.persona : GENTE[0], texto: '', cuando: cuandos(D.hoy)[1][0], cuando_f: '' }),
    arma: (D, ctx, v) => ({ antes: 'Buzón', titulo: 'Nueva pregunta', principal: 'Preguntar', nota: 'Le llega a su Buzón. Sin respuesta, aparece en la revisión del lunes.', bajo: 200,
      campos: [{ k: 'para', tipo: 'seg', t: 'Para quién', ops: GENTE }, { k: 'texto', tipo: 'area', t: 'Pregunta', ph: 'Lo que necesitas saber' }, ...camposFecha(D.hoy, v, 'cuando', 'Para cuándo')] }),
    valida: (v, D) => falta(D, v, 'cuando'), guarda: (v, D) => ['admin/preguntas', { para: v.para, texto: v.texto.trim(), fecha: fechaDe(D.hoy, v.cuando, v.cuando_f) }] },
  cambiar: { lugar: '#/buzon', admin: true,
    inicial: (D, ctx) => { const q = preguntaDe(D, ctx) || {}; return { texto: q.texto || '', cuando: q.fecha ? pickDe(D.hoy, q.fecha) : '', cuando_f: q.fecha || '' }; },
    arma: (D, ctx, v) => { const q = preguntaDe(D, ctx) || {}; return { antes: `Pregunta para ${q.para || ''}`, titulo: 'Cambiar la pregunta', sub: `La hizo ${pidio(q.creada_por)}. Al cambiarla, le aparece como nueva.`, principal: 'Guardar', bajo: 200,
      campos: [{ k: 'texto', tipo: 'area', t: 'Pregunta', ph: 'Lo que necesitas saber' }, ...camposFecha(D.hoy, v, 'cuando', 'Para cuándo', { opc: true })] }; },
    valida: (v, D) => falta(D, v, 'cuando'), guarda: (v, D, ctx) => ['admin/preguntas', { id: Number(String(ctx.arg).slice(1)), texto: v.texto.trim(), fecha: v.cuando ? fechaDe(D.hoy, v.cuando, v.cuando_f) : '' }] },
};
