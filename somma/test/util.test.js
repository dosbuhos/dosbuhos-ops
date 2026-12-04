// Timestamps. Rows migrated from Supabase carry Postgres' "+00" offset, which is
// not valid ISO; rows this Worker writes carry "Z". Both have to reach the app
// as something Date can parse, or every date in the UI reads "Invalid Date".

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iso, txt, lista } from '../src/util.js';

test('a Postgres timestamp from the migrated rows normalises', () => {
  assert.equal(iso('2026-08-07T17:15:30.758253+00'), '2026-08-07T17:15:30.758Z');
  assert.equal(iso('2026-07-16T22:57:14.554975+00'), '2026-07-16T22:57:14.554Z');
});

test('a timestamp this Worker writes passes through', () => {
  assert.equal(iso('2026-12-04T02:34:04.123Z'), '2026-12-04T02:34:04.123Z');
});

test('a SQLite CURRENT_TIMESTAMP is read as UTC', () => {
  assert.equal(iso('2026-12-04 02:34:04'), '2026-12-04T02:34:04.000Z');
});

test('a non-UTC offset is kept', () => {
  assert.equal(iso('2026-08-07T11:15:30-06:00'), '2026-08-07T17:15:30.000Z');
});

test('nothing in, nothing out', () => {
  for (const v of [null, undefined, '', '   ']) assert.equal(iso(v), null);
});

test('junk does not become a date', () => {
  assert.equal(iso('not a date'), null);
});

test('txt trims and caps', () => {
  assert.equal(txt('  hola  '), 'hola');
  assert.equal(txt('abcdef', 3), 'abc');
  assert.equal(txt(null), '');
  assert.equal(txt(undefined), '');
});

test('lista splits, trims and lowercases', () => {
  assert.deepEqual(lista('A@b.com, C@d.com '), ['a@b.com', 'c@d.com']);
  assert.deepEqual(lista(''), []);
  assert.deepEqual(lista(null), []);
});
