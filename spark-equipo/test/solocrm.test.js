import test from 'node:test';
import assert from 'node:assert/strict';
import { soloCRM } from '../src/directorio.js';

const C = [
  { persona: 'José Luis', fecha: '2026-12-22', cuenta: 'estudio luna', contacto: '', telefono: '' },
  { persona: 'José Luis', fecha: '2026-09-14', cuenta: 'estudio luna', contacto: 'mara', telefono: '4155550101' },
  { persona: 'José Luis', fecha: '2026-11-24', cuenta: 'hotel nube baja', contacto: 'Rocío', telefono: 'compras@nubebaja.test' },
  { persona: 'José Luis', fecha: '2026-10-06', cuenta: 'hotel nube baja', contacto: 'Cobranza', telefono: '4155550102' },
  { persona: 'José Luis', fecha: '2026-09-07', cuenta: 'casa tuna', contacto: 'beto', telefono: 'por conseguir' },
  { persona: 'Carlos', fecha: '2026-12-16', cuenta: 'Interno Dos Búhos', contacto: '', telefono: '' },
  { persona: 'Carlos', fecha: '2026-12-16', cuenta: 'Distribuidora Ejemplo', contacto: 'Lupe', telefono: '5555550103' },
];
test('CRM-only accounts enter the book with what the rep already wrote, newest first; Spark edits win; clients and internal rows stay out', () => {
  const dir = [{ clave: 'distribuidora ejemplo', nombre: 'Distribuidora Ejemplo' }];
  const edit = new Map([['hotel nube baja', { telefono: '4155550199' }]]);
  const R = new Map(soloCRM(C, dir, edit).map((d) => [d.clave, d]));
  assert.deepEqual([...R.keys()].sort(), ['casa tuna', 'estudio luna', 'hotel nube baja']);
  assert.deepEqual([R.get('estudio luna').contacto, R.get('estudio luna').telefono, R.get('estudio luna').de_crm], ['mara', '4155550101', ['contacto', 'telefono']]);
  const pb = R.get('hotel nube baja');
  assert.deepEqual([pb.contacto, pb.email, pb.telefono, pb.de_crm], ['Rocío', 'compras@nubebaja.test', '4155550199', ['contacto', 'email']]);
  assert.deepEqual([R.get('casa tuna').telefono, R.get('casa tuna').contacto], ['', 'beto']);
  assert.ok([...R.values()].every((d) => d.prospecto && d.pais === 'México' && d.vendedor === 'José Luis'));
});
