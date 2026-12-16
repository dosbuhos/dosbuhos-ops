import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { ligaNegocio, conectarNegocio, sincronizarGoogle, publicarRespuesta } from '../src/gbp.js';
import { reporte } from '../src/resenas.js';

const AHORA = Date.parse('2026-12-06T02:00:00Z');
const env0 = (d1) => ({ DB: d1, HUB_SECRET: 'h', GMAIL_OAUTH_CLIENT: 'cid', GMAIL_OAUTH_SECRET: 'sec' });

test('Business Profile: sign in, find the location, sync reviews with exact dates, publish a reply', async () => {
  const { d1 } = propia(), env = env0(d1);
  const liga = new URL(await ligaNegocio(env, AHORA));
  assert.equal(liga.searchParams.get('scope'), 'https://www.googleapis.com/auth/business.manage');
  const puts = [];
  const fetcher = async (u, o = {}) => {
    if (u.includes('oauth2')) return new Response(JSON.stringify({ access_token: 'a', refresh_token: 'r' }));
    if (u.includes('/v1/accounts') && !u.includes('locations')) return new Response(JSON.stringify({ accounts: [{ name: 'accounts/1' }] }));
    if (u.includes('/locations?')) return new Response(JSON.stringify({ locations: [{ name: 'locations/9', title: 'Bodega Dos Búhos' }] }));
    if (u.includes('/reviews?')) return new Response(JSON.stringify({ averageRating: 4.6, totalReviewCount: 514, reviews: [
      { reviewId: 'abc', reviewer: { displayName: 'Ana' }, starRating: 'FIVE', comment: 'Hermoso (Translated by Google) Beautiful', createTime: '2026-12-01T18:00:00Z' },
      { reviewId: 'ghi', reviewer: { displayName: 'Luz' }, starRating: 'FOUR', comment: '(Translated by Google) Very good wine\n\n(Original)\nMuy buen vino', createTime: '2026-11-25T18:00:00Z' },
      { reviewId: 'def', reviewer: { displayName: 'Bob' }, starRating: 'TWO', comment: 'Slow', createTime: '2026-11-20T18:00:00Z', reviewReply: { comment: 'Sorry', updateTime: '2026-11-21T18:00:00Z' } }] }));
    if (o.method === 'PUT') { puts.push([u, JSON.parse(o.body)]); return new Response('{}'); }
    throw new Error(u);
  };
  const ok = await conectarNegocio(new Request(`https://x/auth/google-negocio?code=c&state=${liga.searchParams.get('state')}`), env, AHORA, fetcher);
  assert.equal(ok.status, 200);
  assert.deepEqual(await sincronizarGoogle(env, AHORA, { fetcher }), { ok: true, recibidas: 3 });
  const rep = await reporte(env, '365', AHORA);
  assert.deepEqual([rep.resumen.promedioGoogle, rep.resumen.totalGoogle], [4.6, 514]);
  // a review in Spanish arrives as Google's translation followed by the original: the original is kept
  assert.equal(rep.resenas.find((x) => x.id === 'g:ghi').texto, 'Muy buen vino');
  const ana = rep.resenas.find((x) => x.id === 'g:abc');
  assert.deepEqual([ana.texto, ana.exacta, ana.fecha], ['Hermoso', true, Date.parse('2026-12-01T18:00:00Z')]);
  assert.equal(rep.resenas.find((x) => x.id === 'g:def').estado, 'respondida');
  assert.deepEqual(await publicarRespuesta(env, 'g:abc', '¡Gracias, Ana!', 'Eric', AHORA, fetcher), { ok: true });
  assert.match(puts[0][0], /accounts\/1\/locations\/9\/reviews\/abc\/reply$/); assert.deepEqual(puts[0][1], { comment: '¡Gracias, Ana!' });
  assert.equal((await reporte(env, '365', AHORA)).resenas.find((x) => x.id === 'g:abc').respuesta, '¡Gracias, Ana!');
});

test('before Google opens the API, the sync says so plainly', async () => {
  const { d1 } = propia(), env = env0(d1);
  assert.deepEqual(await sincronizarGoogle(env, AHORA), { ok: true, sinCuenta: true });
});
