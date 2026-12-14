import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCode } from '../src/code.js';
test('codes from name and vintage, unique', () => {
  assert.equal(makeCode('Pouilly-Fuissé', '2023', new Set()), 'PF23');
  assert.equal(makeCode('Pommard', '2022', new Set()), 'POM22');
  assert.equal(makeCode('Pommard', '2022', new Set(['POM22'])), 'POM22-2');
  assert.equal(makeCode('Ancestral Brut', 'NV', new Set()), 'AB');
});
