import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptarConversaciones } from '../diseno/app/adaptar.js';

const AHORA = Date.parse('2026-12-21T21:00:00Z');
const chat = { id: 'cb:solo', canal: 'chatbase', fuente: 'Instagram', fecha: AHORA - 86_400_000, actualizada: AHORA - 86_400_000, calificada: true, puntaje: 1, resultado: 'no_resuelta',
  pregunta: '¿Tienen área infantil?', problemas: 1, seguimiento: false, estado: '', area: 'restaurante', nombre: 'Ana' };
const r = { dias: 30, yo: { ventas: true }, resumen: {}, seguimiento: [], cerradas: [], conversaciones: [chat], arreglos: [{ tipo: 'no_sabia', n: 1, ejemplos: [{ id: 'cb:solo', cita: 'No tengo ese dato', arreglo: 'Decir si hay área infantil' }] }] };
const det = { ...chat, mensajes: [{ r: 'u', t: '¿Tienen área infantil?' }, { r: 'b', t: 'No tengo ese dato.' }], problemas: [], historial: [] };

test("Tito's page links each bad chat, and one Tito handled alone opens in the inbox with a note", () => {
  const sin = adaptarConversaciones(r, null, { ahora: AHORA });
  assert.equal(sin.CONVERSACIONES.titoPag.fallas[0][4], 'cb:solo'); assert.equal(sin.CONVERSACIONES.titoPag.malos[0][3], 'cb:solo');
  const con = adaptarConversaciones(r, det, { ahora: AHORA, sel: 'cb:solo' }).CONVERSACIONES.sel;
  assert.equal(con.id, 'cb:solo'); assert.match(con.alerta, /Tito la atendió solo[^]*1 de 5/);
  assert.deepEqual(con.mensajes.map((m) => m[0]), ['Ana', 'Tito']);
  assert.equal(adaptarConversaciones(r, null, { ahora: AHORA, sel: 'cb:otro' }).CONVERSACIONES.sel, null);
});
