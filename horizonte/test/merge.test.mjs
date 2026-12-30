import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyOp, validOp } from '../src/merge.js';

test('later clock wins per field, regardless of arrival order', () => {
  const a = { k: 'task', id: 't1', f: { title: 'A', when: '2026-11-10' }, t: '0001' };
  const b = { k: 'task', id: 't1', f: { when: '2026-11-12' }, t: '0002' };
  const ab = applyOp(applyOp(null, a), b), ba = applyOp(applyOp(null, b), a);
  assert.deepEqual(ab.data, { title: 'A', when: '2026-11-12' });
  assert.deepEqual(ba.data, ab.data);
});
test('older write does not change anything', () => {
  const cur = applyOp(null, { k: 'task', id: 't1', f: { title: 'new' }, t: '0005' });
  const r = applyOp(cur, { k: 'task', id: 't1', f: { title: 'old' }, t: '0003' });
  assert.equal(r.changed, false); assert.equal(r.data.title, 'new');
});
test('op validation', () => {
  assert.ok(validOp({ k: 'task', id: 'x', f: {}, t: '1' }));
  assert.ok(!validOp({ k: 'user', id: 'x', f: {}, t: '1' }));
  assert.ok(!validOp({ k: 'task', id: '', f: {}, t: '1' }));
  assert.ok(!validOp({ k: 'task', id: 'x', f: [], t: '1' }));
});

test('habit logs merge per day', () => {
  assert.ok(validOp({ k: 'habit', id: 'h_1', t: '1', f: { name: 'Water' } }));
  let row = applyOp(null, { k: 'habit', id: 'h_1', t: 'a', f: { name: 'Water', 'd2026-12-30': 1 } });
  row = applyOp(row, { k: 'habit', id: 'h_1', t: 'c', f: { 'd2026-12-30': 3 } });
  row = applyOp(row, { k: 'habit', id: 'h_1', t: 'b', f: { 'd2026-12-30': 2, 'd2026-12-29': 8 } }); // older write: day 30 keeps 3, day 29 lands
  assert.equal(row.data['d2026-12-30'], 3); assert.equal(row.data['d2026-12-29'], 8);
});
