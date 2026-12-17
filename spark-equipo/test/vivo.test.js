import test from 'node:test';
import assert from 'node:assert/strict';
import { buzon, corta, dias, esc, fechaCorta, haceCuanto, masDias, pidio, quien, tareaTel, tareasComp, tareasTel, primerTel, paraWa, hiloCuenta } from '../public/n/vivo.js';
import { tarea_tel, tareas_comp, tareas_tel, TAREA_TEL, TAREAS_COMP, TAREAS_TEL } from '../public/n/kit/fv.js';

// What the app reads from /api/data, turned into what a screen of the kit takes. The tasks here are invented.
const t = (id, persona, vence, mas = {}) => ({ id, persona, titulo: `Tarea ${id}`, detalle: '', cuenta: '', lote: '', vence, estado: 'pendiente', nota: '', hecha_fecha: '', creada_por: 'Eric', ...mas });
const D = (yo, tareas, preguntas = []) => ({ hoy: '2026-12-16', yo, tareas, preguntas });
const REP = { admin: false, dueno: false, persona: 'José Luis', nombre: 'José Luis' }, DIR = { admin: true, dueno: true, persona: null, nombre: 'Tito Alba' };
const T = [t(1, 'José Luis', '2026-12-14', { titulo: 'Pasar <clientes> & "correos"' }), t(2, 'José Luis', '2026-12-16', { lote: 'Seguimientos vencidos', detalle: '12 cajas de Rosado para eventos' }),
  t(3, 'José Luis', '2026-12-18'), t(4, 'José Luis', '2026-12-23'), t(5, 'José Luis', '2026-12-28'), t(6, 'José Luis', '2026-12-29'), t(7, 'José Luis', '2027-01-12'), t(8, 'Carlos', '2026-12-10'),
  t(9, 'José Luis', '2026-12-05', { estado: 'hecha', hecha_fecha: '2026-12-04', nota: 'Visita agendada' }), t(10, 'José Luis', '2026-12-08', { estado: 'hecha', hecha_fecha: '2026-12-11', nota: 'Tarde' }),
  t(11, 'José Luis', '2026-11-20', { estado: 'hecha', hecha_fecha: '2026-11-19' })];

test('dates are days: no time zone moves one', () => {
  assert.equal(masDias('2026-12-28', 7), '2027-01-04'); assert.equal(masDias('2027-03-01', -1), '2027-02-28'); assert.equal(dias('2026-12-16', '2026-12-14'), -2);
  assert.equal(fechaCorta('2026-12-18', '2026-12-16'), 'Vie 18'); assert.equal(fechaCorta('2027-01-12', '2026-12-16'), '12 ene');
  assert.equal(corta('  una   frase larga que no cabe en la línea  ', 20), 'una frase larga que…'); assert.equal(corta('corta', 20), 'corta');
});

test('a rep sees his own tasks, by date, with what each number says', () => {
  const d = tareasTel(D(REP, T));
  assert.deepEqual(d.banda, [['Por hacer', '7', 'Esta semana: 4.', null, null], ['Vencidas', '1', 'La semana pasada: 1.', null, 'r'], ['Hechas a tiempo en diciembre', '1 de 2', '', 50, null]]);
  assert.deepEqual(d.filtros, [['Por hacer', 7, 'n'], ['Alta', 0, 'acc'], ['Vencidas', 1, 'r'], ['Hechas', 2, 'g']]);
  assert.deepEqual(d.vencidas.map((x) => [x.k, x.cuando, x.tono, x.sub]), [[1, 'Vencida 2 días', 'r', 'De Eric · era para el lunes 14']]);
  assert.deepEqual(d.grupos.map(([n, c, L]) => [n, c, L.map((x) => x.k)]), [['Vence hoy', 1, [2]], ['En siete días', 2, [3, 4]], ['Después', 3, [5, 6]]]);
  assert.equal(d.resto, 'Ver la restante'); assert.equal(tareasTel(D(REP, T), { todas: true }).resto, '');
  assert.deepEqual([d.grupos[0][2][0].cuando, d.grupos[0][2][0].tono, d.grupos[0][2][0].sub, d.grupos[0][2][0].campana], ['Hoy', 'a', 'De Eric · 12 cajas de Rosado para eventos', 'Seguimientos vencidos']);
  assert.equal(d.grupos[1][2][0].cuando, 'Vie 18');
});

test('what a person typed is escaped before it reaches the page', () => {
  const d = tareasTel(D(REP, T)), html = tareas_tel(d)[1];
  assert.equal(d.vencidas[0].titulo, 'Pasar &lt;clientes&gt; &amp; &quot;correos&quot;');
  assert.ok(html.includes('aria-label="Marcar hecha: Pasar &lt;clientes&gt; &amp; &quot;correos&quot;"') && !html.includes('<clientes>'));
  assert.ok(html.includes('data-k="1"'), 'a real row says which task it is');
  assert.equal(esc(null), ''); assert.equal(esc("a'b"), 'a&#39;b');
});

test('the filters, and Dirección sees the whole team with the owner on each row', () => {
  assert.deepEqual(tareasTel(D(REP, T), { filtro: 'Hechas' }).grupos.map(([n, c, L]) => [n, c, L.map((x) => [x.k, x.cuando, x.tono])]), [['Hechas en diciembre', 2, [[10, 'Hecha Vie 11', 'a'], [9, 'Hecha Vie 4', 'g']]]]);
  const v = tareasTel(D(REP, T), { filtro: 'Vencidas' }); assert.deepEqual([v.vencidas.length, v.grupos.length, v.resto], [1, 0, '']);
  const dir = tareasTel(D(DIR, T));
  assert.equal(dir.banda[0][1], '8'); assert.deepEqual(dir.vencidas.map((x) => x.sub), ['Carlos · era para el jueves 10', 'José Luis · era para el lunes 14']);
  assert.equal(dir.banda[1][2], 'La semana pasada: 1.', 'task 10 was a day late a week ago');
});

test('who is signed in and the number on the bell', () => {
  assert.deepEqual(quien(DIR), { rol: 'dir', etiqueta: 'Eric · Dirección' }); assert.deepEqual(quien(REP), { rol: 'rep', etiqueta: 'José Luis' });
  const P = [{ para: 'José Luis', respondida: '' }, { para: 'Carlos', respondida: '', respuesta: 'reabierta' }, { para: 'José Luis', respondida: '2026-12-15', respuesta: 'Listo' }];
  assert.equal(buzon(D(REP, [], P)), 1); assert.equal(buzon(D(DIR, [], P)), 2);
});

test('fed the sample, the screen is its frame; fed nothing, it still stands', () => {
  assert.equal(tareas_tel(TAREAS_TEL)[1], tareas_tel()[1]);
  const vacio = tareas_tel(tareasTel(D(REP, [])))[1];
  assert.ok(vacio.includes('Por hacer') && !vacio.includes('Vencidas <'), 'no red block when nothing is late');
});

test('Tareas on the computer: the band, the filters, the list and the task that is open', () => {
  const C = [{ cuenta: 'Casa Olmo', persona: 'José Luis', fecha: '2026-12-15', medio: 'Llamada', resultado: 'Pide la cotización <hoy>' }, { cuenta: 'Casa Olmo', persona: 'José Luis', fecha: '2026-12-01', medio: 'Presencial', resultado: 'Viejo' }];
  const T2 = T.map((x) => (x.id === 1 ? { ...x, cuenta: 'Casa Olmo', lote: 'Crecer 2027', creada: '2026-12-11', detalle: 'Línea uno\nLínea dos' } : x)), m = { ...D(DIR, T2), contactos: C };
  const d = tareasComp(m);
  assert.deepEqual(d.banda.map((b) => [b[1], b[2], b[3], b[4]]), [['8', 'José Luis 7 · Carlos 1.', null, null], ['2', 'La semana pasada: 1. La más vieja: 6 días.', null, 'r'],
    ['3', '1 es de la campaña Seguimientos vencidos.', null, null], ['50%', '1 de 2. Noviembre: 100%.', 50, null]]);
  assert.deepEqual(d.personas, [['Todos', '', 'n'], ['José Luis', 7, 'n'], ['Carlos', 1, 'n'], ['Daniel', 0, 'n']]);
  assert.deepEqual(d.estados, [['Por hacer', 8, 'n'], ['Alta', 0, 'n'], ['Vencidas', 2, 'r'], ['Hechas', 2, 'g']]);
  assert.deepEqual(d.campanas, ['Todas las campañas', 'Crecer 2027 · 1', 'Seguimientos vencidos · 1']);
  assert.deepEqual(d.filas.slice(0, 3).map((f) => [f.k, f.cuando, f.tono, f.quien, f.sel]), [[8, 'Vencida 6 días', 'r', 'Carlos', true], [1, 'Vencida 2 días', 'r', 'José Luis', false], [2, 'Hoy', 'a', 'José Luis', false]]);
  assert.deepEqual(d.ficha.aviso, ['r', 'Vencida', 'Era para el jueves 10', ''], 'the first row is open until another is chosen');
  const una = tareasComp(m, { elegida: 1 }).ficha;
  assert.equal(una.antes, 'José Luis · Crecer 2027 · la pidió Eric el 11 dic'); assert.equal(una.detalle, 'Línea uno<br>Línea dos');
  assert.equal(una.aviso[3], 'Último contacto de José Luis con Casa Olmo: ayer, llamada. &quot;Pide la cotización &lt;hoy&gt;&quot;');
  assert.equal(tareasComp(m, { elegida: null }).ficha, null);
  assert.deepEqual(tareasComp(m, { persona: 'Carlos' }).filas.map((f) => f.k), [8]); assert.deepEqual(tareasComp(m, { campana: 'Crecer 2027' }).filas.map((f) => f.k), [1]);
  const h = tareasComp(m, { estado: 'Hechas' }); assert.deepEqual([h.filas.map((f) => f.cuando), h.ficha.aviso.slice(0, 3), h.ficha.principal], [['Hecha Vie 11', 'Hecha Vie 4'], ['a', 'Hecha tarde', 'El viernes 11'], 'Reabrir']);
  assert.deepEqual(tareasComp({ ...m, yo: REP }).personas, [], 'a rep has no one to choose');
  assert.equal(haceCuanto('2026-11-03', '2026-12-16'), 'el 3 de noviembre');
});

test('the computer screen fed the sample is its frame, and stands on real shapes', () => {
  assert.equal(tareas_comp(TAREAS_COMP), tareas_comp());
  const m = { ...D(DIR, T), contactos: [] };
  for (const est of [{}, { elegida: null }, { estado: 'Hechas' }, { estado: 'Alta' }, { persona: 'Daniel' }]) assert.ok(tareas_comp(tareasComp(m, est)).includes('</main>'));
  assert.ok(tareas_comp(tareasComp(m)).includes('data-k="8"') && tareas_comp(tareasComp(m, { elegida: null })).includes('Ninguna tarea elegida'));
});

test('one task on the phone, and closing a task on the computer', () => {
  const T2 = T.map((x) => (x.id === 3 ? { ...x, cuenta: 'Hotel de nombre muy largo en el centro', lote: 'Crecer 2027', creada: '2026-12-11', creada_por: 'Tito Alba', prioridad: 'Alta', detalle: 'Uno\nDos' } : x));
  const rep = tareaTel(D(REP, T2), 3), dir = tareaTel(D(DIR, T2), 3, { nota: 'A <medias>', error: 'Escribe qué resultó.' });
  assert.deepEqual([rep.antes, rep.cuando, rep.pidio, rep.prioridad, rep.admin, rep.hecha], ['Tarea de Eric · Crecer 2027', ['Viernes 18 dic', 'En 2 días', 'a'], 'Eric, el 11 dic', 'Alta', false, false]);
  assert.deepEqual([dir.antes, dir.admin, dir.nota, dir.error, dir.cuenta_corta], ['Tarea de José Luis · Crecer 2027', true, 'A &lt;medias&gt;', 'Escribe qué resultó.', 'Hotel de nombre muy…']);
  assert.equal(tareaTel(D(REP, T2), 8), null, 'a rep does not open the task of another');
  assert.deepEqual(tareaTel(D(REP, T2), 1).cuando, ['Lunes 14 dic', 'Vencida hace 2 días', 'r']); assert.deepEqual(tareaTel(D(REP, T2), 10).cuando, ['Martes 8 dic', 'Hecha el viernes 11', 'a']);
  const hr = tarea_tel(rep)[1], hd = tarea_tel(dir)[1], hh = tarea_tel(tareaTel(D(REP, T2), 10))[1];
  assert.ok(!hr.includes('aria-pressed') && hr.includes('>Prioridad<') && !hr.includes('Cambiar fecha'), 'a rep reads the priority and the date, he does not set them');
  assert.ok(hd.includes('aria-pressed') && hd.includes('Cambiar fecha') && hd.includes('role="alert"') && hd.includes('Uno<br>Dos'));
  assert.ok(hh.includes('Reabrir') && !hh.includes('id="res"') && hh.includes('Tarde'));
  assert.equal(tarea_tel(TAREA_TEL)[1], tarea_tel()[1]);
  const m = { ...D(DIR, T2), contactos: [] }, c = tareasComp(m, { elegida: 3, cierre: true, nota: 'x', error: '' }).ficha;
  assert.deepEqual([c.cierre, c.admin, c.cuenta], [{ nota: 'x', error: '' }, true, true]);
  const html = tareas_comp(tareasComp(m, { elegida: 3, cierre: true }));
  assert.ok(html.includes('<textarea id="res"') && html.includes('Cancelar') && !html.includes('Cambiar fecha'));
  assert.equal(tareasComp(m, { estado: 'Hechas', elegida: 10, cierre: true }).ficha.cierre, null, 'a closed task is not closed again');
  assert.ok(!tareas_comp(tareasComp({ ...m, yo: REP }, { elegida: 3 })).includes('Editar'), 'a rep cannot edit');
  assert.equal(tareasComp(m, { elegida: 2 }).ficha.aviso[2], 'Miércoles 16');
  assert.deepEqual(['Tito Alba', 'Eric Maycotte', 'Carlos Tapia', ''].map(pidio), ['Eric', 'Eric', 'Carlos', 'Dirección']);
});

test('a phone as people type it: the first number, and the country WhatsApp wants in front', () => {
  assert.deepEqual(['415 555 0100', '(415) 555-0100 / 415 555 0111', '55 5555 0142 y 55 1111 2222', 'ext. 12, 415 555 0100', '', null, '555'].map(primerTel), ['4155550100', '4155550100', '5555550142', '4155550100', '', '', '555']);
  assert.deepEqual([paraWa('415 555 0100'), paraWa('+52 415 555 0100'), paraWa('+52 1 415 555 0100'), paraWa('512 555 0100', true), paraWa('+1 512 555 0100', true), paraWa('')], ['524155550100', '524155550100', '524155550100', '15125550100', '15125550100', '']);
});

test('an account card shows the contact data found in the mail, to use or drop', () => {
  const D = { hoy: '2026-12-17', yo: { admin: true }, contactos: [], tareas: [], notas_cuenta: [], cuentas: [], vinos_cuenta: [],
    sugerencias_contacto: [{ id: 7, clave: 'la cava', cuenta: 'La Cava', campo: 'telefono', valor: '415 123 4567', fuente: 'Gerardo <g@lacava.mx> · correo a joseluis del 2026-12-10' }] };
  const h = hiloCuenta(D, 'La Cava', {}, true);
  assert.deepEqual(h.hallado, [{ k: '7', campo: 'Teléfono', valor: '415 123 4567', fuente: 'Gerardo &lt;g@lacava.mx&gt; · correo a joseluis del 2026-12-10' }]);
  assert.equal(hiloCuenta({ ...D, sugerencias_contacto: [] }, 'La Cava', {}, true).hallado.length, 0);
});
