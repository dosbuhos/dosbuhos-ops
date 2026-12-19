import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOTOS, PACKSHOTS, SEPARADOR, pedirImagen, armarImagen, paraPegar, fotoDe, trucoDe } from '../src/lechuza.js';
import { PEGAR, paraPegar as paraPegarApp } from '../public/n/programas.js';

const respuesta = (adjuntar, canva) => `Dirección: A · Collage de gabinete · Enfoque 2: foto real
La idea: el tamal llega a la capilla más grande que la capilla.
Adjuntar en ChatGPT: ${adjuntar}
En Canva: ${canva}
Titular ES: Tamales de guardar.
Titular EN: A feast day, kept properly.
Línea de datos: Domingo 7 de febrero · 13:00 a 17:00 · Reserva en dosbuhos.com
${SEPARADOR}
LECHUZA · Tamales y tintos · Direction A: Collage de gabinete

TASK
Make one image.`;

test('every photo and packshot key is unique and served from the card app', () => {
  for (const l of [FOTOS, PACKSHOTS]) {
    assert.equal(new Set(l.map((x) => x.k)).size, l.length);
    for (const x of l) assert.match(x.ruta, /^\/(press\/files\/photos|photos)\/[\w./-]+\.jpg$/);
  }
});

test('the photo and the packshot named by key get their real address; an unknown key is flagged', () => {
  const t = armarImagen(respuesta('capilla', 'tempranillo'));
  assert.match(t, /^Adjuntar en ChatGPT: capilla · https:\/\/hola\.dosbuhos\.com\/press\/files\/photos\/01-estate\/DosBuhos_Estate_Architecture_2016_5760px-02\.jpg$/m);
  assert.match(t, /^En Canva: recorte de Tempranillo 2022 · https:\/\/hola\.dosbuhos\.com\/press\/files\/photos\/05-bottles\/packshots\//m);
  assert.equal(fotoDe(t), 'https://hola.dosbuhos.com/press/files/photos/01-estate/DosBuhos_Estate_Architecture_2016_5760px-02.jpg');
  assert.match(armarImagen(respuesta('"capilla" (la de frente)', 'sin botella')), /^Adjuntar en ChatGPT: capilla · https:/m);
  const mala = armarImagen(respuesta('torre-toscana', 'sin botella'));
  assert.match(mala, /no está en el índice de Lechuza/); assert.equal(fotoDe(mala), '');
  assert.match(armarImagen(respuesta('nada', 'sin botella')), /^Adjuntar en ChatGPT: nada$/m);
});

test('Copiar takes only the prompt, so the headline never reaches ChatGPT; old texts copy whole', () => {
  const t = armarImagen(respuesta('capilla', 'sin botella'));
  for (const f of [paraPegar, paraPegarApp]) {
    assert.match(f(t), /^LECHUZA · /); assert.doesNotMatch(f(t), /Titular|Tamales de guardar|hola\.dosbuhos/);
    assert.equal(f('Estilo: COLLAGE\nPrompt: …'), 'Estilo: COLLAGE\nPrompt: …');
  }
  assert.equal(PEGAR, SEPARADOR);
});

test('the request carries the system, the photo index and, for another version, the one already written', () => {
  const p = pedirImagen();
  for (const s of ['Enfoque 2', 'bodega-arte-mesa', 'tempranillo', 'Zone A, top 0–33%', 'rises into it', 'CHECK BEFORE YOU SHOW ME', SEPARADOR, 'nunca traducido', 'sin penachos']) assert.ok(p.includes(s), s);
  assert.doesNotMatch(p, /YA EXISTE/);
  const otra = pedirImagen(armarImagen(respuesta('capilla', 'sin botella')));
  assert.match(otra, /YA EXISTE ESTA VERSIÓN/); assert.match(otra, /Dirección: A · Collage/); assert.doesNotMatch(otra.split('YA EXISTE')[1], /Make one image/);
});

test('the bag of tricks: the request offers more than collage and steers away from the tricks used this month', () => {
  const p = pedirImagen();
  for (const t of ['Sombra', 'Escala', 'Anatomía', 'Grabado', 'Sustitución', 'Truco: <Sombra', 'Tipografía en Canva:', 'tres voces']) assert.ok(p.includes(t), t);
  assert.doesNotMatch(p, /YA USADOS/);
  assert.match(pedirImagen('', ['Collage de gabinete', 'Escala', 'Escala']), /YA USADOS EN OTRAS PIEZAS DEL MES: Collage de gabinete, Escala\./);
  assert.equal(trucoDe('Truco: Escala · Enfoque 1: sin lugar\nLa idea: x'), 'Escala');
  assert.equal(trucoDe('Dirección: A · Collage de gabinete · Enfoque 2: foto real'), 'Collage de gabinete');
  assert.equal(trucoDe('Estilo: COLLAGE'), '');
});

test('exact measurements, the wrapped-label bottle and the complete closing layer are in every request', () => {
  const p = pedirImagen();
  for (const s of ['MEDIDAS', '30 cm de alto × 9 cm de ancho', 'objeto ancla', 'Pipeta de barrica', 'del mismo diámetro de punta a punta', 'etiqueta en blanco que envuelve', 'Nunca se pega un recorte plano', 'Cierre:', '@vinedodosbuhos', 'EVITE EL EXCESO', 'Create a brand-new image from this description; there is nothing to edit.']) assert.ok(p.includes(s), s);
  assert.doesNotMatch(p, /no reference image/);
});

test('how to ask ChatGPT: fresh chat per piece, numbered references, change-only edits, exact parts composited', () => {
  const p = pedirImagen();
  for (const s of ['Un chat nuevo por pieza', 'Change only X', 'Image 1 is the scene to keep', 'se compone encima', '1% del alto del cuadro']) assert.ok(p.includes(s), s);
});
