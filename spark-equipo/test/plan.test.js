import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, DIR, REP } from './modelo.js';
import { planComp, planTel, compromisoTel, eventosComp, eventosTel, eventoTel, puedeEvento, estrategiaComp, estrategiaTel, promoComp, promoTel, lunesComp, lunesTel, numerosLunes, pestanasPlan } from '../public/n/plan.js';
import { plan_comp, plan_tel, eventos_comp, eventos_tel, estrategia_comp, estrategia_tel, lunes_comp, lunes_tel, ficha_tel, plan_ficha_comp, PLAN_COMP, LUNES_TEL } from '../public/n/kit/fz.js';
import { FORMAS } from '../public/n/formas.js';

const CARLOS = { admin: true, dueno: false, persona: 'Carlos', nombre: 'Carlos Tapia' };

test('the pages of Plan: four for Dirección, three for a rep; the 90-day plan first, the Monday review last', () => {
  assert.deepEqual(pestanasPlan(modelo(DIR), false), ['Plan de 90 días', 'Promociones y estrategia', 'Eventos', 'Revisión del lunes']);
  assert.deepEqual(pestanasPlan(modelo(DIR), true), ['90 días', 'Promociones', 'Eventos', 'Lunes']);
  assert.deepEqual(pestanasPlan(modelo(REP), true), ['Plan de 90 días', 'Promociones y estrategia', 'Eventos']);
  const sin = modelo(CARLOS); delete sin.lunes;
  assert.deepEqual(pestanasPlan(sin, false), ['Plan de 90 días', 'Promociones y estrategia', 'Eventos'], 'an administrator without the review does not get its tab');
});

test('the 90-day plan: groups by when, the owner\'s actions, and the team\'s view', () => {
  const D = modelo(DIR), d = planComp(D);
  assert.deepEqual(d.filtros, [['Vencidos', 2, 'r'], ['Esta semana', 1, 'a'], ['Después', 1, 'n'], ['Hechos', 1, 'g']]);
  assert.equal(d.filtro, 'Esta semana'); assert.deepEqual(d.filas.map((f) => [f.titulo, f.cuando]), [['Lista de restaurantes de lujo en San Miguel', 'Vie 18']]);
  assert.deepEqual(d.ficha.botones.map((b) => b[0]), ['Marcar hecho', 'Cambiar fecha']); assert.deepEqual(d.ficha.enlaces.map((e) => e[0]), ['Editar', 'Ocultar al equipo', 'Quitar']);
  const v = planComp(D, { filtro: 'Vencidos' });
  assert.deepEqual(v.filas.map((f) => f.titulo), ['Reglas de custodia de &lt;muestras&gt; <span style="font-weight: 400; color: #655f56;">· solo tú</span>', 'Lista de precios 2027 <span style="font-weight: 400; color: #655f56;">· solo tú</span>']);
  const h = planComp(D, { filtro: 'Hechos' });
  assert.deepEqual([h.ficha.nota[1], h.ficha.botones.map((b) => b[0])], ['Está en la carpeta de &lt;Ópalo&gt;.<br>Lo revisó Carlos.', ['Reabrir']]);
  assert.equal(planComp(D, { elegido: '1', quitar: 1 }).ficha.enlaces[2][0], 'Toca otra vez para quitarlo');
  const c = planComp(modelo(CARLOS));
  assert.deepEqual([c.boton, c.ficha.enlaces, c.ficha.botones.map((b) => b[0])], ['', [], ['Marcar hecho']], 'another administrator marks done but does not change the plan');
  assert.deepEqual(planTel(D).filas.map((f) => f[4]), ['3']); assert.equal(compromisoTel(D, '3').datos[1][1], '<b>Viernes 18 de diciembre</b>');
  assert.ok(plan_comp(d).includes('data-k="3"') && plan_tel(planTel(D))[1].includes('data-k="3"') && ficha_tel(compromisoTel(D, '4'))[1].includes('Vencido 16 días'));
  assert.equal(plan_comp(PLAN_COMP), plan_comp());
});

test('events: who decides, the filter, and what is owed', () => {
  const D = modelo(DIR), d = eventosComp(D);
  assert.deepEqual(d.filtros, [['Por autorizar', 2, 'a'], ['Autorizados', 0, 'n'], ['Por reportar', 1, 'r'], ['Cerrados', 1, 'g']]);
  assert.deepEqual(d.banda.map((b) => b.v), ['2', '6', '$26,500', '1']);
  assert.deepEqual(d.ficha.celdas.map((c) => c[1]), ['$1,600', '$18,000', 'Dir. comercial']); assert.deepEqual(d.ficha.botones.map((b) => b[0]), ['Autorizar', 'No autorizar']);
  const C = modelo(CARLOS), e2 = C.eventos.find((e) => e.id === 2), e1 = C.eventos.find((e) => e.id === 1);
  assert.deepEqual([puedeEvento(C, e2).decide, puedeEvento(C, e2).deDireccion, puedeEvento(C, e1).decide], [false, true, true], 'nobody but the owner decides on his own event');
  const R = modelo(REP), r = eventosTel(R);
  assert.deepEqual([r.resolver.length, r.filas.map((f) => f[0]), r.banda[2][0]], [1, ['Cata para el piso de Casa Olmo'], 'Venta atribuida a tus eventos']);
  assert.deepEqual(eventoTel(R, '3').botones.map((b) => b[0]), ['Cerrar evento']); assert.equal(eventoTel(R, '2'), null, 'a rep sees only his own events');
  assert.ok(eventos_comp(d).includes('Cómo se autoriza un evento') && eventos_tel(r)[1].includes('#/plan/eventos/3'));
});

test('promotions and strategy: what the team sees and what Dirección keeps', () => {
  const D = modelo(DIR), d = estrategiaComp(D);
  assert.deepEqual(d.promos.filas.map((f) => [f[0], f[4][0]]), [['Bonificación 8%', 'Vigente'], ['Cierres de inicio de año', 'En preparación']]);
  assert.equal(d.iniciativas, null, 'initiatives live in Plan de 90 días'); assert.equal(d.banda[0].l, 'Promociones vigentes'); assert.equal(d.docs.filas.length, 1);
  const R = modelo(REP), r = estrategiaTel(R);
  assert.deepEqual([r.promos.filas.map((f) => f[0]), r.docs], [['Bonificación 8%'], null], 'a rep sees what is shown to the team');
  assert.deepEqual(r.banda[0].slice(0, 2), ['Promociones vigentes', '1'], 'a band value is a number; the name goes under it'); assert.match(r.banda[0][2], /^Bonificación 8%\./);
  const p = promoComp(D, '1');
  assert.ok(p.datos.some(([k]) => k === 'Fonda Ámbar · José Luis') && promoTel(R, '1').celdas.length === 2 && promoTel(R, '2') === null);
  assert.ok(estrategia_comp(d).includes('data-k="p1"') && estrategia_tel(r)[1].includes('#/plan/estrategia/p1') && plan_ficha_comp(p).includes('Ver las') === false);
});

test('the Monday review: the plan\'s numbers, what waits for a decision, and the team one by one', () => {
  const D = modelo(DIR), n = numerosLunes(D);
  assert.deepEqual(n.map((x) => [x.clave, x.v, x.manual, x.a]), [['venta', '$244,000', false, '#/ventas/mes'], ['registro', '0 de 3', false, '#/cuentas/seguimiento'], ['vencido', '$186,000', false, '#/cuentas/cobranza'],
    ['distribuidores', '1 de 3', true, ''], ['sanmiguel', '6 de 9', true, '']]);
  const d = lunesComp(D, { abierta: 'José Luis' });
  assert.deepEqual(d.personas.filas.map((p) => p.nombre), ['José Luis', 'Carlos', 'Daniel'], 'only the team; a consultant who left keeps her points in the setup');
  assert.deepEqual(d.decidir.map((x) => x[4]), ['crm~José Luis', 'crm~Carlos', 'crm~Daniel', 'plan~4', 'ev~1', 'ev~2']);
  assert.deepEqual(d.personas.filas[0].abierta.puntos.map((p) => [p[2], p[3]]), [['', [['Hacer tarea', true]]], ['Ya es tarea de José Luis · mié 16', []]]);
  assert.ok(lunes_comp(d).includes('data-k="José Luis"') && lunes_tel(lunesTel(D))[1].includes('Agregar tarea de la junta'));
  assert.equal(lunes_tel(LUNES_TEL)[1], lunes_tel()[1]);
  // it starts with what was asked and is late or unopened; what comes out of it is tasks
  assert.deepEqual(d.pasos.map((x) => x[0]), ['Lo que se pidió', 'Para decidir', 'Persona por persona', 'Lo que sale de la junta']);
  assert.equal(d.acuerdos.titulo, 'Lo que sale de esta junta');
});
test('the Monday review: what was asked and is late or still unopened', async () => {
  const { pedidosLunes, pedidosLunesTel, cuentaLunes } = await import('../public/n/pide.js');
  const D = modelo(DIR), d = pedidosLunes(D), hoy = D.hoy;
  assert.ok(d.filas.length && d.filas.every((f) => { const t = D.tareas.find((x) => String(x.id) === f.k); return t.estado !== 'hecha' && (t.vence < hoy || !t.vista) && t.creada_por !== t.persona; }));
  assert.equal(d.cuenta, String(cuentaLunes(D))); assert.equal(d.pedir, false); assert.deepEqual(d.controles, []);
  const t = pedidosLunesTel(D); assert.ok(t.sin_pedir && t.titulo === '1. Lo que se pidió' && t.filas.length <= 5);
  const { pedidos_comp, pediste_tel } = await import('../public/n/kit/fg.js');
  assert.ok(pedidos_comp(d).includes('1. Lo que se pidió') && !pediste_tel(t).includes('Pedir algo'));
});

test('the forms of Plan save what today\'s routes take', () => {
  const D = modelo(DIR);
  assert.deepEqual(FORMAS.compromiso.guarda({ persona: 'Carlos', fecha: '2027-01-20', titulo: ' Cata en Monterrey ', medida: '', etapa: 'Enero', visible: 'Todo el equipo' }, D),
    ['admin/plan', { persona: 'Carlos', fecha: '2027-01-20', titulo: 'Cata en Monterrey', medida: '', etapa: 'Enero', visible: 'si' }]);
  assert.deepEqual(FORMAS.compromiso_fecha.guarda({ fecha: '2027-01-08' }, D, { arg: '4' })[1], { id: 4, persona: 'Dirección', titulo: 'Reglas de custodia de <muestras>', medida: 'Firmadas por cada vendedor', etapa: 'Enero', fecha: '2027-01-08' });
  assert.deepEqual(FORMAS.compromiso_hecho.guarda({ nota: ' Listo ' }, D, { id: 4 }), ['plan/hecho', { id: 4, nota: 'Listo' }]);
  assert.deepEqual(FORMAS.lunes_numero.guarda({ valor: '2' }, D, { clave: 'distribuidores' }), ['admin/lunes', { clave: 'distribuidores', valor: 2 }]);
  assert.deepEqual(FORMAS.evento_no.guarda({ nota: 'No ahora' }, D, { arg: '2' }), ['admin/eventos', { id: 2, decision: 'rechazado', nota: 'No ahora' }]);
  assert.deepEqual(FORMAS.evento_pedir.guarda({ nombre: 'X', tipo: 'Otro', fecha: '2027-02-01', lugar: '', distribuidor: '', objetivo: 'Y', cuentas: '', costo: '1,500', botellas: '6', venta: '12,000' }, D)[1],
    { nombre: 'X', tipo: 'Otro', fecha: '2027-02-01', lugar: '', distribuidor: '', objetivo: 'Y', cuentas_objetivo: '', costo: 1500, botellas: 6, venta_esperada: 12000 });
  assert.deepEqual(FORMAS.meta.valida({ url: 'drive.google.com/x' }), { url: 'La liga debe empezar con https://' });
  assert.deepEqual(FORMAS.promo_doc.guarda({ archivo: 'a.pdf', archivo_b: { nombre: 'a.pdf', mime: 'application/pdf', b64: 'AA==' } }, D, { arg: 'p1' }), ['admin/promociones', { archivo_para: 1, archivo: { nombre: 'a.pdf', mime: 'application/pdf', b64: 'AA==' } }]);
});

// Plan de 90 días made of initiatives: a row of `iniciativas` or a campaign of tasks; where each stands; what a rep sees.
test('initiatives: their tasks, where they stand, the latest first among the late', async () => {
  const { iniciativas, plan90Comp, plan90Tel } = await import('../public/n/ini.js');
  const D = modelo(DIR); D.iniciativas = [{ id: 1, nombre: 'Crecer 2027', porque: 'Más cuentas de lujo.', mide: '10 cuentas', limite: '2027-03-31', lleva: 'José Luis', visible: 1, cerrada: '' }];
  const I = iniciativas(D), c = I.find((x) => x.nombre === 'Crecer 2027');
  assert.ok(c.r && c.L.length === 1 && c.lleva === 'José Luis');
  assert.ok(I.find((x) => x.nombre === 'Seguimientos vencidos'), 'a campaign of tasks with no row is an initiative too');
  const d = plan90Comp(D); assert.equal(d.pestanas[0], 'Plan de 90 días'); assert.ok(d.ficha && d.boton === 'Nueva iniciativa');
  assert.equal(d.filas[0].estado === 'Atrasada' || d.filas[0].estado === 'En riesgo' || d.filas[0].estado === 'En tiempo', true);
  const R = modelo(REP); R.iniciativas = []; const t = plan90Tel(R); assert.equal(t.boton, ''); assert.ok(t.tarjetas.length >= 1);
  // one sorter: whose initiatives, and in what order
  const { ordenIni } = await import('../public/n/ini.js');
  assert.deepEqual(d.controles, [['Persona', 'Todos'], ['Ordenar', 'Lo atrasado primero']]);
  const n = plan90Comp(D, { iOrden: 'Nombre' }).filas.map((f) => f.nombre); assert.deepEqual(n, [...n].sort((a, b) => a.localeCompare(b, 'es')));
  const jl = plan90Comp(D, { iPersona: 'José Luis' }); assert.ok(jl.filas.every((f) => I.find((x) => x.nombre === f.nombre).L.some((t) => t.persona === 'José Luis') || f.lleva.includes('José Luis')));
  assert.equal(plan90Comp(D, { iPersona: 'Nadie' }).vacio, 'Nadie no tiene tareas en ninguna iniciativa.');
  const h = ordenIni(D, { iPersona: 'José Luis' }); assert.equal(h.titulo_ini, 'Persona'); assert.ok(h.iniciativas.some(([p, s]) => p === 'José Luis' && s) && /^Ver \d+ iniciativa/.test(h.ver));
});
