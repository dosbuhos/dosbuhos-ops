import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, DIR, REP } from './modelo.js';
import { recMandar, recVinos, recMateriales, recFotos, recFoto, recPremios, recDonde, docs, GRUPOS_D, textoGrupo } from '../public/n/rec3.js';
import { rec_mandar, rec_vinos, rec_materiales, rec_fotos, rec_premios, rec_donde } from '../public/n/kit/fk.js';

const MAT = [{ id: 1, categoria: 'Presentaciones', titulo: 'Brand deck 2025', url: 'https://hola.dosbuhos.com/docs/Dos-Buhos-Brand-Deck-2025.pdf' }];
const con = (yo) => { const D = modelo(yo); D.materiales = MAT; return D; };
const G = [{ es: 'La finca', items: [['/press/library/thumbs/a.jpg', '/press/files/photos/a.jpg'], ['/press/library/thumbs/b.jpg', '/press/files/photos/b.jpg']] }];

test('Para mandar: the four winery links and the club, each with a photo, and the person\'s own card', () => {
  const d = recMandar(con(REP), true);
  assert.deepEqual(d.ligas.map((x) => x.k), ['b-visita', 'b-restaurante', 'b-eventos', 'b-tienda', 'club']);
  assert.ok(d.ligas.every((x) => /^https:\/\/hola\.dosbuhos\.com\/photos\/[\w-]+\.jpg$/.test(x.foto)));
  assert.equal(d.tarjeta.titulo, 'hola.dosbuhos.com/joseluis');
  assert.match(rec_mandar(d)[1], /Mandar mi tarjeta/);
});

test('Vinos: every wine or one family, medals marked gold', () => {
  const D = con(DIR), T = recVinos(D, false), B = recVinos(D, true, 'Blancos');
  assert.equal(T.vinos.length, 19); assert.ok(B.vinos.length > 0 && B.vinos.length < 19); assert.equal(B.cuenta, `${B.vinos.length} vinos`);
  assert.ok(T.vinos.some((v) => v.premios.some(([, oro]) => oro)));
  assert.match(rec_vinos(B)[1], /Familia|Mostrar/);
});

test('Materiales y fotos: the client documents, what Dirección added, the logos; photos by category once loaded', () => {
  const D = con(DIR), K = docs(D).map((x) => x.k);
  assert.deepEqual([K[0], K.includes('m1'), K[K.length - 1], K.includes('visita'), K.includes('tarjeta')], ['sommeliers', true, 'logos', false, false]);
  const cerrado = recMateriales(D, false, false, null), cargando = recMateriales(D, false, true, null), listo = recMateriales(D, true, true, G), fallo = recMateriales(D, true, true, false);
  assert.deepEqual([cerrado.cargando, cargando.cargando, listo.cats.length, listo.fotos_total, fallo.cats.length], [false, true, 1, '2 fotos', 0]);
  assert.equal(recMateriales(con(REP), true, false, null).boton, '', 'only Dirección adds materials');
  assert.match(rec_materiales(fallo)[1], /No se pudieron cargar las fotos/);
  const f = recFotos(D, true, G[0]), F = recFoto(G[0], 1);
  assert.equal(f.fotos.length, 2); assert.equal(F.url, 'https://hola.dosbuhos.com/press/files/photos/b.jpg'); assert.equal(F.pie, 'La finca · 2 de 2');
  assert.match(rec_fotos(f)[1], /‹ Categorías/);
});

test('Premios: the latest award on top, each wine with up to four and how many more', () => {
  const d = recPremios(con(DIR), true);
  assert.ok(d.vinos.length > 10); assert.match(d.arriba, /: /);
  assert.ok(d.vinos.every((v) => v.premios.length <= 5));
  assert.match(rec_premios(d)[1], /Mandar la lista de premios/);
});

test('Dónde nos venden: by kind, city by city, the US marked; the text to send', () => {
  assert.ok(GRUPOS_D.includes('Distribuidores') && !GRUPOS_D.includes('Importador'));
  const d = recDonde(con(DIR), false, 'Tiendas');
  assert.equal(d.grupo, 'Tiendas'); assert.ok(d.filas.some(([c]) => /Estados Unidos/.test(c)));
  assert.equal(recDonde(con(DIR), true, 'nada').grupo, GRUPOS_D[0]);
  assert.match(textoGrupo('Tiendas'), /^Dos Búhos · Tiendas en México/);
  assert.match(rec_donde({ ...d, copiado: true })[1], /Lista copiada/);
});
