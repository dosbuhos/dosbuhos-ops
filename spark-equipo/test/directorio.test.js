import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, REP, DIR } from './modelo.js';
import { dirComp, dirTel, faltan, lineaPorClave, mensajeEncuesta, puedeCon, pendienteDe, ligaDe } from '../public/n/directorio.js';
import { deDirectorio, cuentaDe, claveDe, encuestaDe, tocaEncuesta, fichaTel } from '../public/n/cuentas.js';
import { directorio_comp, directorio_tel, DIRECTORIO_COMP, DIRECTORIO_TEL } from '../public/n/kit/fw.js';
import { FORMAS } from '../public/n/formas.js';
import { falta, abreForma } from '../public/n/forma.js';

// Cuentas, Directorio on real data: the book with who to talk to at each account, what is missing, the surveys and the forms.
test('the book on the computer: what is missing, by zone, and the card of a line', () => {
  const D = modelo(DIR), d = dirComp(D);
  assert.deepEqual(d.banda.map((b) => [b.l, b.v, b.de, b.t, b.tono]), [['Cuentas en el libro', '7', '', '5 en México · 2 en Estados Unidos.', null], ['Con datos completos', '2', 'de 5', 'Meta: 5 de 5 el lunes 28.', null],
    ['Sin correo', '3', '', 'Sin persona de contacto: 2.', 'a'], ['Encuestas del trimestre', '0 contentos', '', 'De 1 respuesta. 1 no contento: hay que llamarle.', null], ['Les toca encuesta', '2', '', 'Clientes activos sin encuesta en 90 días.', 'a']]);
  assert.deepEqual(d.falta, ['Faltan datos en 3 cuentas.', 'Cada una necesita persona de contacto, teléfono y correo.', ['José Luis: 2', 'Sin dueño: 1']], 'what is missing is asked of the accounts in Mexico: the ones in the United States are the importer\'s to keep');
  assert.deepEqual(d.filtros, [['Todas', 7, 'n'], ['Incompletas', 3, 'a'], ['México', 5, 'n'], ['Estados Unidos', 2, 'n'], ['Con copeo', 2, 'n'], ['Les toca encuesta', 2, 'a']]);
  assert.deepEqual(d.grupos.map(([z, n, L]) => [z, n, L.map((x) => x.cuenta)]), [['Bajío', 4, ['Café Nuevo', 'Fonda Ámbar', 'Hotel Piedra Viva', 'Rosa de Sal']], ['Centro', 1, ['Casa Olmo']], ['Estados Unidos · Texas', 2, ['Lone Star Vinos', 'Tejas Wine Bar']]]);
  const filas = Object.fromEntries(d.grupos.flatMap(([, , L]) => L).map((x) => [x.cuenta, x]));
  assert.deepEqual([filas['Hotel Piedra Viva'].contacto, filas['Hotel Piedra Viva'].correo, filas['Hotel Piedra Viva'].copeo, filas['Hotel Piedra Viva'].encuesta], ['Mariana Ruiz, compras', false, ['Rosado', 'acc'], ['Le toca', 'a']]);
  assert.deepEqual([filas['Rosa de Sal'].copeo, filas['Rosa de Sal'].encuesta, filas['Casa Olmo'].encuesta, filas['Café Nuevo'].atiende, filas['Café Nuevo'].contacto, filas['Lone Star Vinos'].encuesta, filas['Casa Olmo'].no],
    [['Por confirmar', 'n'], ['No contento · 1 dic', 'r'], ['Enviada hace 3 días', 'n'], 'Sin dueño', '', null, '—']);
  assert.deepEqual([d.elegida, d.ficha.nombre, d.ficha.antes, d.ficha.gente, d.ficha.encuesta], ['cafe nuevo', 'Café Nuevo', 'Bar · San Miguel · nadie la atiende todavía', [['Sin nombre', '', [['415 555 0199', false], ['correo', true]]]], null],
    'the first line in view is open; a prospect that has not bought gets no survey');
  const h = dirComp(D, { elegida: 'hotel piedra viva' });
  assert.deepEqual([h.ficha.antes, h.ficha.acciones, h.ficha.editar, h.ficha.gente, h.ficha.datos, h.ficha.enlaces, h.tel, h.irCuenta], ['Hotel · San Miguel · la atiende José Luis', [['WhatsApp', 'wa'], ['Llamar', 'tel']], true,
    [['Mariana Ruiz', 'compras', [['415 555 0100', false], ['correo', true]]]], [['Copeo', 'Rosado.'], ['Encuesta', 'Le toca. La última, el 14 sep: contento.']], ['Abrir su seguimiento'], '4155550100', '#/cuentas/seguimiento/Hotel%20Piedra%20Viva']);
  assert.deepEqual([h.ficha.encuesta.para, h.ficha.encuesta.texto], ['Encuesta para Mariana Ruiz', 'Hola Mariana, soy Eric, de Dos Búhos. Gracias por tenernos en el hotel este año. ¿Me regalas 20 segundos para decirnos cómo te hemos atendido? Es una carita y un comentario.']);
  assert.equal(dirComp(D, { elegida: 'rosa de sal' }).ficha.datos[1][1], 'No contento, el 1 dic. "El último pedido llegó &lt;tarde&gt;."');
  assert.deepEqual([dirComp(D, { elegida: null }).ficha, dirComp(D, { elegida: 'lone star vinos' }).ficha.encuesta, dirComp(D, { elegida: 'lone star vinos' }).ficha.datos], [null, null, [['Copeo', 'No sabemos.']]]);
  // an account in the United States is listed as it is: nothing is asked of it
  const us = dirComp(D, { elegida: 'lone star vinos' });
  assert.deepEqual([filas['Lone Star Vinos'].pide, filas['Hotel Piedra Viva'].pide, us.ficha.sin, us.ficha.gente, h.ficha.sin], [false, true, 'Sin contacto anotado.', [['Tom', '', [['tom@lonestar.example', false]]]], '']);
  const tj = dirComp(D, { elegida: 'tejas wine bar' }).ficha;
  assert.deepEqual([tj.antes, tj.acciones, tj.editar, tj.gente, tj.datos, tj.encuesta, tj.enlaces], ['Restaurante / bar · San Antonio · la atiende Eric (La Competencia)', [], true, [], [['Copeo', 'No sabemos.'], ['Notas', '14 cajas en 2026 · Tempranillo, Rosado · rep. Laura']], null, []]);
  // what somebody reckons the account could buy is its own line, and so is who touched its record last
  const P = modelo(DIR); Object.assign(P.cuentas.find((c) => c.clave === 'hotel piedra viva'), { botellas_mes: 36, actualizado: '2026-12-02', por: 'José Luis Zamora' });
  assert.deepEqual(dirComp(P, { elegida: 'hotel piedra viva' }).ficha.datos, [['Copeo', 'Rosado.'], ['Podría comprar', '36 botellas al mes.'], ['Encuesta', 'Le toca. La última, el 14 sep: contento.'], ['Actualizada', 'El 2 dic, por José.']]);
  assert.deepEqual([d.usa.filas.length, d.usa.resto, dirComp(D, { usa: true }).usa.filas.length, dirComp(D, { usa: true }).usa.resto, d.usa.filas[0]], [4, 'Ver los 5', 5, '', ['Hill Country Wine Co.', 'Texas', '41']]);
  // the search looks at the name, the person, the phone and the city; a filter narrows the list
  assert.deepEqual(dirComp(D, { busca: 'MARIANA' }).grupos.map(([z, n, L]) => [z, n, L.length]), [['Bajío', 1, 1]]);
  assert.deepEqual([dirComp(D, { busca: '5550142' }).grupos[0][2][0].cuenta, dirComp(D, { busca: 'austin' }).grupos[0][0], dirComp(D, { busca: 'zzz' }).grupos, dirComp(D, { busca: 'zzz' }).vacio, dirComp(D, { busca: '<a>' }).busca], ['Casa Olmo', 'Estados Unidos · Texas', [], 'Ninguna cuenta con eso.', '&lt;a&gt;']);
  assert.deepEqual(dirComp(D, { filtro: 'Les toca encuesta' }).grupos.flatMap(([, , L]) => L.map((x) => x.cuenta)), ['Fonda Ámbar', 'Hotel Piedra Viva']);
  // a long book: forty lines, with each zone's heading and its count, and the rest on request
  const M = modelo(DIR); for (let i = 0; i < 50; i++) M.directorio.push({ ...M.directorio[0], clave: `x${i}`, nombre: `Cuenta ${String(i).padStart(2, '0')}`, zona_nombre: i < 45 ? 'Bajío' : 'Norte' });
  const m = dirComp(M); assert.deepEqual([m.grupos.map(([z, n, L]) => [z, n, L.length]), m.resto, dirComp(M, { todas: true }).resto], [[['Bajío', 49, 40], ['Centro', 1, 0], ['Norte', 5, 0], ['Estados Unidos · Texas', 2, 0]], 'Ver las 57', '']);
  const html = directorio_comp(h); assert.ok(html.includes('id="busca-dir"') && html.includes('data-k="hotel piedra viva"') && html.includes('Enviar por WhatsApp') && html.includes('Nueva cuenta') && !html.includes('<Peña>'));
  assert.ok(directorio_comp(dirComp(D, { elegida: null })).includes('Ninguna cuenta elegida') && directorio_comp(dirComp(D, { busca: 'zzz' })).includes('Ninguna cuenta con eso.'));
  assert.equal(directorio_comp(DIRECTORIO_COMP), directorio_comp());
});

test('a rep\'s book on the phone: his accounts and the prospects nobody carries', () => {
  const R = modelo(REP), d = dirTel(R);
  assert.deepEqual(d.banda, [['Directorio completo', '1 de 4', 'Meta: 4 de 4 el lunes 28.', 25, null], ['Sirven por copa', '1', 'Confirmado en su ficha.', null, null]]);
  assert.deepEqual(d.filtros, [['Todas', 4, 'n'], ['Incompletas', 3, 'a'], ['Con copeo', 2, 'acc'], ['Les toca encuesta', 2, 'a']]);
  assert.deepEqual(d.filas, [['Café Nuevo', 'Falta el comprador', '415 555 0199', [['Falta comprador', 'a'], ['Falta correo', 'a']], '#/cuentas/directorio/cafe%20nuevo'],
    ['Fonda Ámbar', 'Falta el comprador', '', [['Encuesta: le toca', 'a'], ['Falta comprador', 'a'], ['Falta teléfono', 'a'], ['Falta correo', 'a']], '#/cuentas/directorio/fonda%20ambar'],
    ['Hotel Piedra Viva', 'Mariana Ruiz, compras', '415 555 0100', [['Copeo: Rosado', 'acc'], ['Encuesta: le toca', 'a'], ['Falta correo', 'a']], '#/cuentas/directorio/hotel%20piedra%20viva'],
    ['Rosa de Sal', 'Ana Solís, dueña', '415 555 0120', [['Copeo por confirmar', 'n'], ['Encuesta: no contento', 'r']], '#/cuentas/directorio/rosa%20de%20sal']]);
  assert.deepEqual([dirTel(R, { busca: 'ana' }).filas.map((f) => f[0]), dirTel(R, { filtro: 'Con copeo' }).filas.length, dirTel(R, { busca: 'zzz' }).vacio], [['Rosa de Sal'], 2, 'Ninguna cuenta con eso.']);
  assert.equal(lineaPorClave(R, 'casa olmo'), null, 'not his'); assert.equal(lineaPorClave(R, 'cafe nuevo').nombre, 'Café Nuevo');
  const D = modelo(DIR), t = dirTel(D); assert.deepEqual(t.filas.slice(0, 2).map((f) => [f[0], f[3][0]]), [['Café Nuevo', ['Sin dueño', 'a']], ['Casa Olmo', ['Carlos', 'n']]], 'Dirección is told who carries each one, and which nobody does');
  const h = directorio_tel(d)[1]; assert.ok(h.includes('id="busca-dir"') && h.includes('data-ir="#/cuentas/directorio/cafe%20nuevo"'));
  assert.equal(directorio_tel(DIRECTORIO_TEL)[1], directorio_tel()[1]);
});

test('a line of the book is an account: its row in the CRM, or the line itself with nothing registered', () => {
  const D = modelo(DIR), R = modelo(REP), l = (k) => lineaPorClave(D, k);
  assert.equal(deDirectorio(D, l('hotel piedra viva')).cuenta, 'Hotel Piedra Viva');
  const c = deDirectorio(D, l('cafe nuevo')); assert.deepEqual([c.cuenta, c.persona, c.sinCRM, c.cliente, claveDe(D, c)], ['Café Nuevo', '', true, '', 'Café Nuevo']);
  assert.equal(cuentaDe(R, 'Café Nuevo').cuenta, 'Café Nuevo', 'a prospect nobody carries is open to a rep'); assert.equal(fichaTel(R, 'Café Nuevo').registrar, true);
  // the card of a line with nothing registered says what it is; an account in the United States is shown as it is, with no survey
  const fa = fichaTel(R, 'Fonda Ámbar'), tw = fichaTel(D, 'Tejas Wine Bar');
  assert.deepEqual([fichaTel(R, 'Café Nuevo').sigue, fa.directorio.map((r) => [r[0], r[1], r[3]]), fa.pie], [['a', 'Sin registro', 'Todavía no compra y no tiene contactos en el CRM.'],
    [['Contacto', 'Falta', 'a'], ['Teléfono', 'Falta', 'a'], ['Correo', 'Falta', 'a'], ['Encuesta', 'Le toca', 'a']], [['Enviar encuesta', 'mail']]]);
  assert.deepEqual([tw.sigue, tw.directorio.map((r) => [r[0], r[1], r[3]]), tw.pie, tw.editar], [['g', 'Sin registro', 'Está en Estados Unidos: no lleva registro en el CRM.'], [['Contacto', '—', ''], ['Teléfono', '—', ''], ['Correo', '—', '']], [], true]);
  // what a card says right after something was saved on it, by what it was
  const dijo = (de) => fichaTel(R, 'Hotel Piedra Viva', { guardado: true, guardadoDe: de }).guardado.texto;
  assert.deepEqual([dijo('contacto'), dijo('cuenta'), dijo('cuenta_nueva'), dijo('encuesta'), fichaTel(R, 'Hotel Piedra Viva').guardado], ['Contacto guardado. También quedó en tu hoja de Drive.', 'Datos guardados.', 'Cuenta creada.', 'Encuesta registrada. Falta enviar el mensaje que se abrió.', null]);
  // an account the CRM knows by another name is found through its Zoho client
  const X = modelo(DIR); X.seguimiento.find((s) => s.cuenta === 'Rosa de Sal').cuenta = 'rosa d sal';
  assert.equal(deDirectorio(X, lineaPorClave(X, 'rosa de sal')).cuenta, 'rosa d sal');
  assert.deepEqual([faltan(l('fonda ambar')), faltan(l('casa olmo')), puedeCon(R, l('cafe nuevo')), puedeCon(R, l('casa olmo')), puedeCon(D, l('casa olmo'))], [['persona de contacto', 'teléfono', 'correo'], [], true, false, true]);
  assert.deepEqual([tocaEncuesta(D, l('hotel piedra viva')), tocaEncuesta(D, l('rosa de sal')), tocaEncuesta(D, l('cafe nuevo')), tocaEncuesta(D, l('lone star vinos'))], [true, false, false, false]);
  assert.deepEqual([encuestaDe(D, 'Casa Olmo', l('casa olmo')).frase, encuestaDe(D, 'Nadie').frase, encuestaDe(D, 'Nadie').tag], ['Enviada el 13 dic, sin respuesta.', 'Sin enviar.', null]);
  assert.equal(mensajeEncuesta(R, l('fonda ambar')), 'Hola, soy José Luis, de Dos Búhos. Gracias por tenernos en el restaurante este año. ¿Me regalas 20 segundos para decirnos cómo te hemos atendido? Es una carita y un comentario.');
  // whoever writes signs with their own name: another person of Dirección is not Eric
  assert.ok(mensajeEncuesta({ ...D, yo: { admin: true, dueno: false, persona: null, nombre: 'Diane Maycotte' } }, l('casa olmo')).startsWith('Hola Raúl, soy Diane, de Dos Búhos.') && mensajeEncuesta({ ...D, yo: { admin: true } }, l('casa olmo')).startsWith('Hola Raúl, te escribimos de Dos Búhos.'));
});

test('the forms of an account: a new one, what is known of it, and its survey', () => {
  const R = modelo(REP), D = modelo(DIR), N = FORMAS.cuenta_nueva, v = abreForma(N, 'cuenta_nueva', R, {}).v, fn = N.arma(R, {}, v);
  assert.deepEqual([v.tipo, v.zona, v.persona, fn.campos.map((c) => c.k), fn.campos.find((c) => c.k === 'zona').ops], ['Restaurante', 'Bajío', 'José Luis', ['nombre', 'tipo', 'zona', 'ciudad', 'contacto', 'telefono', 'email'], ['Bajío', 'CDMX y Centro', 'Noroeste (Tijuana, Sonora, Sinaloa, Chihuahua)']]);
  assert.deepEqual(falta(fn, v, N, R, {}), { nombre: 'Falta este dato.', email: 'Pon un teléfono o un correo.' });
  assert.deepEqual(falta(fn, { ...v, nombre: 'hotel  piedra VIVA', telefono: '1' }, N, R, {}), { nombre: 'Ya hay una cuenta con ese nombre.' });
  const w = { ...v, nombre: ' Hacienda El Mirador ', tipo: 'Hotel', zona: 'CDMX y Centro', ciudad: 'Coyoacán', contacto: 'Luz, compras', telefono: '55 1234 5678' };
  assert.deepEqual(N.guarda(w, R, {}), ['cuenta/nueva', { nombre: 'Hacienda El Mirador', tipo: 'Hotel', zona: 'centro', ciudad: 'Coyoacán', contacto: 'Luz, compras', telefono: '55 1234 5678', email: '', persona: 'José Luis' }]);
  assert.equal(N.luego(w), '#/cuentas/directorio/hacienda%20el%20mirador', 'once created, its line opens');
  const vd = abreForma(N, 'cuenta_nueva', D, {}).v; assert.deepEqual([vd.persona, N.arma(D, {}, vd).campos.some((c) => c.k === 'persona'), N.guarda({ ...w, persona: 'Tito · casa' }, D, {})[1].persona, N.guarda({ ...w, persona: 'Carlos' }, D, {})[1].persona], ['Tito · casa', true, 'Tito', 'Carlos']);
  // what is known of an account: it starts from its record and its line, and is saved whole
  const E = FORMAS.cuenta, cx = { arg: 'hotel%20piedra%20viva', lugar: '#/cuentas/directorio' }, e = abreForma(E, 'cuenta', R, cx).v;
  assert.deepEqual([e.contacto, e.puesto, e.telefono, e.email, e.tipo, e.fase, e.copeo, e.copeo_vino, e.pausa], ['Mariana Ruiz', 'compras', '415 555 0100', '', 'Hotel', 'La del último registro', 'Sí, nos sirven por copa', 'Rosado', 'No']);
  assert.deepEqual(falta(E.arma(R, cx, e), e, E, R, cx), {}, 'nothing is required: what is not known stays empty');
  assert.deepEqual(E.guarda({ ...e, email: ' mariana@piedraviva.example ', fase: 'Catalogado', copeo: 'Propuesto, sin respuesta', botellas: '36', pausa: 'Sí, hasta que paguen', tipo: 'Sin definir' }, R, cx), ['cuenta', { nombre: 'Hotel Piedra Viva', contacto: 'Mariana Ruiz',
    puesto: 'compras', email: 'mariana@piedraviva.example', telefono: '415 555 0100', ciudad: 'San Miguel', estado: 'Guanajuato', tipo: '', notas: '', copeo: 'propuesto', copeo_vino: 'Rosado', carta: '', fase: 'Catalogado', botellas_mes: '36', pausa: 'si' }]);
  assert.equal(E.guarda(e, R, cx)[1].pausa, '', 'the pause is sent only when it changes');
  // from the follow-up list the same form finds the account's line; an account with no line keeps its own name
  const cs = { arg: 'Hotel%20Piedra%20Viva', lugar: '#/cuentas/seguimiento' }; assert.equal(E.guarda(abreForma(E, 'cuenta', R, cs).v, R, cs)[1].nombre, 'Hotel Piedra Viva');
  const ch = { arg: 'Hostal%20Cuatro%20Vientos', lugar: '#/cuentas/seguimiento' }, eh = abreForma(E, 'cuenta', R, ch).v; assert.deepEqual([E.arma(R, ch, eh).titulo, eh.contacto, eh.tipo, E.guarda(eh, R, ch)[1].nombre], ['Hostal Cuatro Vientos', '', 'Sin definir', 'Hostal Cuatro Vientos']);
  assert.deepEqual(falta(E.arma(R, { arg: 'nadie', lugar: '#/cuentas/directorio' }, e), e, E, R, { arg: 'nadie', lugar: '#/cuentas/directorio' }), { contacto: 'Esa cuenta ya no está.' });
  // the survey: the message can be changed, it goes out by WhatsApp or by mail, and it is kept under whoever carries the account
  const S = FORMAS.encuesta, s = abreForma(S, 'encuesta', D, cx).v, fs = S.arma(D, cx, s);
  assert.deepEqual([s.medio, s.mensaje.startsWith('Hola Mariana, soy Eric, de Dos Búhos.'), fs.principal, fs.icono, fs.sub, S.ventana(s), S.ventana({ medio: 'Correo' })], ['WhatsApp', true, 'Mandar por WhatsApp', 'wa', 'Mariana Ruiz, compras. La última fue el 14 de septiembre: contento.', true, false]);
  assert.deepEqual([S.arma(D, cx, { ...s, medio: 'Correo' }).principal, S.arma(D, cx, { ...s, medio: 'Correo' }).icono, S.guarda(s, D, cx)], ['Mandar por correo', 'mail', ['encuestas', { cliente: 'Hotel Piedra Viva', persona: 'José Luis' }]]);
  assert.deepEqual(falta(fs, { ...s, mensaje: ' ' }, S, D, cx), { mensaje: 'Falta este dato.' });
  const cu = { arg: 'cafe%20nuevo', lugar: '#/cuentas/directorio' }; assert.deepEqual([S.arma(D, cu, s).sub, S.guarda(s, D, cu)[1]], ['Todavía no responde ninguna.', { cliente: 'Café Nuevo', persona: '' }]);
  // a survey still waiting for its answer goes again as it is: the same link, a reminder for a message, and nothing new saved
  const co = { arg: 'casa%20olmo', lugar: '#/cuentas/directorio' }, so = abreForma(S, 'encuesta', D, co).v, fo = S.arma(D, co, so);
  assert.deepEqual([pendienteDe(D, 'Casa Olmo').token, pendienteDe(D, 'Hotel Piedra Viva'), pendienteDe(D, 'Rosa de Sal'), ligaDe(D, pendienteDe(D, 'Casa Olmo')), ligaDe(D, { url: 'https://x.example/e/1', token: 'z' })], ['t3', null, null, 'https://encuesta.example/e/t3', 'https://x.example/e/1']);
  assert.deepEqual([so.mensaje, fo.principal, fo.nota, S.guarda(so, D, co)], ['Hola Raúl, soy Eric, de Dos Búhos. Te dejo otra vez la encuesta: son 20 segundos para decirnos cómo te hemos atendido. Es una carita y un comentario.', 'Volver a mandar por WhatsApp',
    'Va la misma liga que se mandó el 13 de diciembre; no se registra otra.', null]);
  const viejo = modelo(DIR); viejo.encuestas.find((e) => e.token === 't3').creada = '2026-08-01'; assert.equal(pendienteDe(viejo, 'Casa Olmo'), null, 'one sent long ago and never answered is not sent again: the account is due a new one');
  const oc = dirComp(D, { elegida: 'casa olmo' }).ficha.encuesta; assert.deepEqual([oc.enviar, oc.nota, oc.texto.startsWith('Hola Raúl, soy Eric, de Dos Búhos. Te dejo otra vez la encuesta')], ['Volver a enviar por WhatsApp', 'Va la misma liga que se mandó el 13 dic. Abre WhatsApp con el mensaje; la respuesta queda en esta ficha.', true]);
});
