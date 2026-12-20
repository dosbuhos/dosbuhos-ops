// How a message reads on a card (Eric, 20 Dec 2026): forward headers, subject line and footers out; paragraphs and
// line breaks kept; an email's hard line wraps joined again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { limpiarMensaje } from '../diseno/app/adaptar.js';

const CUERPO = '¡Hola, equipo de Dos Búhos!\r\n\r\nSoy Veronica, especialista de viajes de Rutopía. Estoy organizando un viaje\r\npara dos adultos que estarán en San Miguel de Allende en junio o julio de\r\n2027.\r\n\r\nSaludos,\r\nVeronica Ondine Thomas\r\nTravel Specialist | Rutopía';

test('a guest email keeps its paragraphs and signature, with the wraps joined and the subject line out', () => {
  const { texto, interno, reenvio } = limpiarMensaje(`Asunto: Solicitud de cotización\n${CUERPO}\n\nEnviado desde mi iPhone\nAVISO DE PRIVACIDAD: bla`, true);
  assert.equal(texto, '¡Hola, equipo de Dos Búhos!\n\nSoy Veronica, especialista de viajes de Rutopía. Estoy organizando un viaje para dos adultos que estarán en San Miguel de Allende en junio o julio de 2027.\n\nSaludos,\nVeronica Ondine Thomas\nTravel Specialist | Rutopía');
  assert.equal(interno, false); assert.equal(reenvio, null);
});

test('an internal forward loses its header block and says who wrote it and when', () => {
  const t = `[Interno, no le llegó al cliente] ---------- Forwarded message ---------\nFrom: Veronica Thomas <veronica@rutopia.com>\nDate: Wed, Dec 2, 2026 at 16:34\nSubject: Solicitud de cotización |\nJunio/Julio 2027\nTo: <reservaciones@dosbuhos.com>\n\n\n${CUERPO}`;
  const { texto, interno, reenvio } = limpiarMensaje(t, true);
  assert.equal(interno, true);
  assert.deepEqual(reenvio, { de: 'Veronica Thomas', correo: 'veronica@rutopia.com', fecha: 'Wed, Dec 2, 2026 at 16:34' });
  assert.match(texto, /^¡Hola, equipo de Dos Búhos!/); assert.doesNotMatch(texto, /Forwarded|From:|Subject:|To:/);
});

test('a chat message keeps its own line breaks and is not re-wrapped', () => {
  assert.equal(limpiarMensaje('Hola\nsomos 4\n\n¿tienen mesa?', false).texto, 'Hola\nsomos 4\n\n¿tienen mesa?');
});

// Programas (Eric, 20 Dec 2026): a suggestion that already started says it is running, never "Faltan -2 días".
test('a running suggestion counts the days it has left', async () => {
  const { situacion } = await import('../diseno/app/programas.js');
  assert.equal(situacion({ clave: 'regala', f: '2026-12-18', fin: '2026-12-24' }, '2026-12-20')[0], 'En curso, quedan 4 días');
  assert.equal(situacion({ clave: 'regala', f: '2026-12-18', fin: '2026-12-24' }, '2026-12-24')[0], 'En curso, último día');
  assert.equal(situacion({ clave: 'regala', f: '2026-12-18', fin: '2026-12-24' }, '2026-12-26')[0], 'Ya pasó');
  assert.equal(situacion({ clave: 'comida', f: '2026-12-25' }, '2026-12-20')[0], 'Faltan 5 días');
  assert.equal(situacion({ clave: 'comida', f: '2026-12-25' }, '2026-12-25')[0], 'Es hoy');
});
