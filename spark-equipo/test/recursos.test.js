import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, DIR, REP } from './modelo.js';
import { materiales, recursosComp, recursosTel, materialTel, dondeComp, premiosComp, vinoTel, textoPremios, textoDonde, reglas } from '../public/n/recursos.js';
import { recursos_comp, recursos_tel, donde_comp, premios_comp, premios_tel, premio_vino, RECURSOS_COMP, DONDE_COMP } from '../public/n/kit/fr.js';
import { ficha_tel } from '../public/n/kit/fz.js';

const MAT = [{ id: 1, categoria: 'Presentaciones', titulo: 'Brand deck 2025', url: 'https://hola.dosbuhos.com/docs/Dos-Buhos-Brand-Deck-2025.pdf', nota: 'Presentación de la <marca>' },
  { id: 3, categoria: 'Notas de cata', titulo: 'Fichas técnicas 2025 (español)', url: 'https://hola.dosbuhos.com/docs/Dos-Buhos-Fichas-Tecnicas-2025-ES.pdf', nota: '' }, { id: 4, categoria: 'Otros', titulo: 'Carpeta', url: 'https://drive.google.com/x', nota: '' }];
const con = (yo) => { const D = modelo(yo); D.materiales = MAT; return D; };

test('the materials: the links Dirección added, the bottle photos, by kind', () => {
  const D = con(DIR), M = materiales(D);
  assert.deepEqual(M.slice(0, 3).map((m) => [m.k, m.cat, m.formato]), [['m1', 'Presentaciones', 'PDF · 16 páginas · 3.4 MB'], ['m3', 'Fichas', 'PDF · 22 páginas · 3.8 MB'], ['m4', 'Otros', 'Drive']]);
  assert.equal(M.filter((m) => m.cat === 'Fotos').length, 19);
  const d = recursosComp(D);
  assert.deepEqual(d.filtros.map((f) => f[0]), ['Fichas', 'Listas de precios', 'Presentaciones', 'Fotos', 'Otros', 'Dónde nos venden']);
  assert.deepEqual([d.filtro, d.filas.map((f) => f.clave), d.ficha.enlaces], ['Fichas', ['m3'], [['Quitar', '']]]);
  assert.deepEqual(d.banda.map((b) => [b[0], b[1], b[3]]), [['Materiales', '22', null], ['Promoción vigente', 'Bonificación 8%', null], ['Lista de precios 2027', 'Falta', 'a']]);
  assert.match(recursosComp(D, { filtro: 'Listas de precios' }).vacio, /Falta la lista de precios/);
  assert.deepEqual(recursosComp(D, { busca: 'MARCA' }).filas.map((f) => f.t), ['Brand deck 2025'], 'the search looks through every kind');
  assert.equal(recursosComp(con(REP)).ficha.enlaces.length, 0, 'a rep does not remove materials');
  assert.ok(recursos_comp(d).includes('data-k="m3"') && recursos_comp(recursosComp(D, { reglas: true })).includes('Semana sin el CRM al día'));
  assert.equal(recursos_comp(RECURSOS_COMP), recursos_comp());
  const t = recursosTel(con(REP));
  assert.deepEqual([t.boton, t.promos.filas[0][4]], ['', 'Tus cuentas cerca: Fonda Ámbar.']);
  assert.ok(recursos_tel(t)[1].includes('data-k="m3"') && ficha_tel(materialTel(D, 'm1'))[1].includes('Presentación de la &lt;marca&gt;') && materialTel(D, 'm9') === null);
  assert.equal(reglas(D)[3][1], 'Cuesta 5% de la comisión del mes, cada vez, hasta 20%. Se aplica al cierre del mes.');
});

test('where we are sold and the awards come from the QR card\'s list', () => {
  const D = con(DIR), d = dondeComp(D);
  assert.equal(d.grupos[0].titulo, 'México: distribuidores'); assert.ok(d.grupos.some((g) => g.titulo === 'México: en la bodega' && !g.filas.length && g.nota));
  assert.deepEqual(dondeComp(D, { busca: 'vivid' }).grupos.map((g) => [g.titulo, g.filas]), [['México: distribuidores', [['Ciudad de México', 'Vivid Distribución']]]]);
  assert.ok(donde_comp(d).includes('Copiar lista') && donde_comp(DONDE_COMP) === donde_comp());
  assert.match(textoDonde('México: Distribuidores'), /^Dos Búhos · Distribuidores en México\nCiudad de México: /);
  assert.equal(recursosTel(D, { filtro: 'Dónde nos venden' }).grupos.length, d.grupos.length);
  const p = premiosComp(D, { elegido: 2 }), w = premio_vino(2);
  assert.ok(premios_comp(p).includes('data-k="v2"') && premios_comp(premiosComp(D, { modo: 'Por concurso' })).includes('Vinos premiados'));
  assert.match(textoPremios(w), /· Dos Búhos\n/); assert.ok(ficha_tel(vinoTel(w))[1].includes('Del más alto al más reciente') && premios_tel(1, 'gren')[1].includes('Grenache'));
});
