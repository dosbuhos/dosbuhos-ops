import test from 'node:test';
import assert from 'node:assert/strict';
import { propia, growth, historia, cuenta } from './d1.js';
import { fechaRelativa, importar, analizarPendientes, reporte, marcar, quienEs, leerAnalisis, tokenImportar, tokenValido } from '../src/resenas.js';

const AHORA = Date.parse('2026-12-06T02:00:00Z'), DIA = 86_400_000;
const lote = (rs, extra = {}) => ({ fuente: 'google', promedio: 4.6, total: 513, resenas: rs, ...extra });
const r = (id, estrellas, texto, cuando, o = {}) => ({ id, autor: `Autor ${id}`, autorInfo: 'Local Guide · 3 reviews', estrellas, texto, cuando, respuesta: '', ...o });

test('Google\'s relative dates become a point in time', () => {
  assert.equal(fechaRelativa('2 days ago', AHORA), AHORA - 2 * DIA);
  assert.equal(fechaRelativa('Edited a year ago', AHORA), AHORA - 365 * DIA);
  assert.equal(fechaRelativa('a week ago', AHORA), AHORA - 7 * DIA);
  assert.equal(fechaRelativa('hace 3 meses', AHORA), Math.round(AHORA - 3 * 30.4 * DIA));
});

test('staff names match the roster through nicknames and accents', () => {
  const roster = [{ nombre: 'Jessica', rol: 'Líder de piso', alias: '["jess"]' }, { nombre: 'Ángel Daniel', rol: 'Sommelier', alias: '["angel"]' }];
  assert.deepEqual(quienEs('Jess', roster), { nombre: 'Jessica', rol: 'Líder de piso', conocido: true });
  assert.deepEqual(quienEs('la mesera Jessica', roster).nombre, 'Jessica');
  assert.equal(quienEs('Angel', roster).nombre, 'Ángel Daniel');
  assert.deepEqual(quienEs('PEDRO', roster), { nombre: 'Pedro', rol: '', conocido: false });
});

test('import, read, report: themes, staff, origin, the reply queue and the draft', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  await importar(env, lote([
    r('a', 5, 'Jess nos atendió increíble, venimos de Monterrey para mi cumpleaños. El vino rosado buenísimo.', '2 days ago', { respuesta: '¡Gracias!', respuestaCuando: '1 day ago' }),
    r('b', 2, 'La comida tardó una hora y nadie nos explicó.', '3 weeks ago'),
    r('c', 4, '', 'a month ago'),
  ]), AHORA);
  const vistos = [];
  const fetcher = async (u, o) => {
    const body = JSON.parse(o.body), texto = body.messages[0].content; vistos.push(texto);
    assert.match(body.system, /Jessica \(Líder de piso\)/);
    const i = (k) => Number(new RegExp(`### Reseña (\\d+) · \\d estrellas · de Autor ${k}`).exec(texto)[1]);
    return new Response(JSON.stringify({ content: [{ type: 'tool_use', input: { resenas: [
      { i: i('a'), idioma: 'es', sentimiento: 'positivo', resumen: 'Cumpleaños, gran servicio', temas: [{ tema: 'servicio', tono: 'pos', cita: 'Jess nos atendió increíble' }, { tema: 'vino', tono: 'pos', cita: 'El vino rosado buenísimo' }],
        personal: [{ nombre: 'Jess', tono: 'pos', cita: 'nos atendió increíble' }], origen: 'Monterrey', pais: 'México', ocasion: 'cumpleanos', grupo: '', borrador: 'NO DEBE GUARDARSE' },
      { i: i('b'), idioma: 'es', sentimiento: 'negativo', resumen: 'Espera larga', temas: [{ tema: 'espera', tono: 'neg', cita: 'La comida tardó una hora' }, { tema: 'espera', tono: 'neg', cita: 'repetido' }],
        personal: [], origen: '', pais: '', ocasion: '', grupo: '', prioridad: 'alta', borrador: 'Gracias por contarnos...' } ] } }] }));
  };
  const a = await analizarPendientes(env, AHORA, { fetcher });
  assert.deepEqual(a, { ok: true, analizadas: 2, faltan: 0 });
  assert.equal(vistos.length, 1); assert.ok(!vistos[0].includes('Autor c'));                        // stars only: no call
  const rep = await reporte(env, '365', AHORA);
  assert.equal(rep.muestra, false);
  assert.deepEqual([rep.resumen.promedioGoogle, rep.resumen.totalGoogle, rep.resumen.n, rep.resumen.promedio, rep.resumen.porResponder, rep.resumen.alertas], [4.6, 513, 3, 3.67, 2, 1]);
  assert.deepEqual(rep.temas.map((t) => [t.tema, t.menciones, t.pctPos]), [['vino', 1, 100], ['servicio', 1, 100], ['espera', 1, 0]]);
  assert.ok(rep.porMes.every((m) => m.altas + m.bajas === m.n)); assert.equal(rep.porMes.reduce((x, m) => x + m.bajas, 0), 1);   // the bar's two parts
  assert.deepEqual(rep.personal.map((p) => [p.nombre, p.menciones, p.pos, p.conocido]), [['Jessica', 1, 1, true]]);
  assert.deepEqual(rep.quienes.paises, [{ k: 'México', n: 1 }]); assert.deepEqual(rep.quienes.ocasiones, [{ k: 'cumpleanos', n: 1 }]);
  assert.deepEqual(rep.porResponder.map((x) => [x.id, x.prioridad]), [['g:b', 'alta'], ['g:c', 'baja']]);
  assert.equal(rep.porResponder[0].borrador, 'Gracias por contarnos...');
  assert.equal(rep.resenas.find((x) => x.id === 'g:a').borrador, '');                               // already answered on Google: no draft
  assert.equal(rep.resenas.find((x) => x.id === 'g:a').estado, 'respondida');
  // The team marks it answered; it leaves the queue.
  assert.equal(await marcar(env, 'g:b', { estado: 'respondida', quien: 'Eric' }, AHORA), true);
  assert.equal((await reporte(env, '365', AHORA)).resumen.porResponder, 1);
  assert.equal(await marcar(env, 'g:b', { estado: 'publicada' }, AHORA), false);
});

test('a review whose text is gone loses what was read in it', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  await importar(env, lote([r('x', 5, 'Venimos de Monterrey, Jess increíble', '1 week ago')]), AHORA);
  const fetcher = async () => new Response(JSON.stringify({ content: [{ type: 'tool_use', input: { resenas: [{ i: 0, idioma: 'es', sentimiento: 'positivo', resumen: 'Bien',
    temas: [{ tema: 'servicio', tono: 'pos', cita: 'Jess increíble' }], personal: [{ nombre: 'Jess', tono: 'pos' }], origen: 'Monterrey', pais: 'México', ocasion: '', grupo: '' }] } }] }));
  await analizarPendientes(env, AHORA, { fetcher });
  await importar(env, lote([r('x', 5, '', '1 week ago')]), AHORA);
  await analizarPendientes(env, AHORA, { fetcher: async () => { throw new Error('no debe llamar'); } });
  const x = (await reporte(env, '365', AHORA)).resenas[0];
  assert.deepEqual([x.texto, x.temas, x.personal, x.pais, x.idioma, x.sentimiento], ['', [], [], '', '', 'positivo']);
});

test('a second import keeps the first date and sends changed text back to be read', async () => {
  const { d1 } = propia(), env = { DB: d1 };
  await importar(env, lote([r('x', 5, 'Bonito', '2 months ago')]), AHORA);
  await d1.prepare("UPDATE resenas SET analizada=1").run();
  await importar(env, lote([r('x', 5, 'Bonito', '2 months ago')]), AHORA + 10 * DIA);               // same text, ten days later
  let f = await d1.prepare("SELECT * FROM resenas WHERE id='g:x'").first();
  assert.equal(f.fecha, Math.round(AHORA - 2 * 30.4 * DIA)); assert.equal(f.analizada, 1);
  await importar(env, lote([r('x', 4, 'Bonito pero caro', '2 months ago')]), AHORA + 11 * DIA);
  f = await d1.prepare("SELECT * FROM resenas WHERE id='g:x'").first();
  assert.equal(f.analizada, null); assert.equal(f.estrellas, 4);
});

test('reviews next to the restaurant\'s guests per month', async () => {
  const { d1 } = propia(), G = growth();
  historia(G.db, '2026-10-10', 100000, 500);
  await importar({ DB: d1 }, lote([r('m', 5, '', '6 weeks ago')]), AHORA);
  const rep = await reporte({ DB: d1, GROWTH: G.d1 }, '365', AHORA);
  const oct = rep.comensales.find((x) => x.mes === '2026-10');
  assert.deepEqual([oct.resenas, oct.comensales, oct.porMil], [1, 500, 2]);
});

test('a month whose guests Parrot did not count yet has no rate', async () => {
  const { d1 } = propia(), G = growth();
  cuenta(G.db, { fecha: '2026-09-20', comensales: 3 }); cuenta(G.db, { fecha: '2026-11-21', comensales: 4 });
  await importar({ DB: d1 }, lote([r('m', 5, '', '80 days ago'), r('n', 4, '', '2 weeks ago')]), AHORA);
  const rep = await reporte({ DB: d1, GROWTH: G.d1 }, '365', AHORA), mes = (m) => rep.comensales.find((x) => x.mes === m);
  assert.deepEqual([mes('2026-09').comensales, mes('2026-09').porMil], [null, null]);                // before COMENSALES_DESDE
  assert.deepEqual([mes('2026-11').comensales, mes('2026-11').porMil], [4, 250]);
});

test('sample data is shown only while there are no real reviews', async () => {
  const { d1 } = propia(), env = { DB: d1 };
  await importar(env, lote([{ ...r('s', 5, 'muestra', '2 days ago'), muestra: true }]), AHORA);
  assert.equal((await reporte(env, '365', AHORA)).muestra, true);
  await importar(env, lote([r('real', 4, '', '2 days ago')]), AHORA);
  const rep = await reporte(env, '365', AHORA);
  assert.equal(rep.muestra, false); assert.deepEqual(rep.resenas.map((x) => x.id), ['g:real']);
});

test('the import link is signed and expires', async () => {
  const env = { HUB_SECRET: 'h' }, t = await tokenImportar(env, AHORA);
  assert.equal(await tokenValido(env, t, AHORA + 60_000), true);
  assert.equal(await tokenValido(env, t, AHORA + 31 * 60_000), false);
  assert.equal(await tokenValido(env, `${t.split('.')[0]}.falsa`, AHORA), false);
});

test('a reply without the tool still reads the list, and bad values are dropped', () => {
  const x = leerAnalisis({ content: [{ type: 'text', text: '[{"i":0,"sentimiento":"raro","resumen":"r","temas":[{"tema":"comida","tono":"neg"},{"tema":"otro"}],"ocasion":"viaje"}]' }] })[0];
  assert.deepEqual([x.sentimiento, x.temas.length, x.ocasion], ['positivo', 1, '']);
});
