// The flyer maker's knowledge is generated from lechuza/: it must match the playbook in the repo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { saber } from '../scripts/lechuza-saber.mjs';

test('src/lechuza-saber.js is up to date with lechuza/ (run node scripts/lechuza-saber.mjs)', () => {
  assert.equal(readFileSync(new URL('../src/lechuza-saber.js', import.meta.url), 'utf8'), saber());
});
test('the playbook carries the parts the flyer maker relies on', async () => {
  const { PLAYBOOK, EJEMPLOS, PROMPTS_MUESTRA, EDICION_MUESTRA } = await import('../src/lechuza-saber.js');
  for (const s of ['## 2. The idea', '## 3. The image prompt recipe', '## 4. Setting the type', '## 6. Checks before showing anything', 'optical size 24']) assert.ok(PLAYBOOK.includes(s), s);
  assert.ok(EJEMPLOS.includes('Doce *lugares*.'));
  assert.deepEqual(Object.keys(PROMPTS_MUESTRA), ['mesa', 'mandiles', 'cuaderno']);
  assert.ok(EDICION_MUESTRA.includes('Change only the glass wine thief'));
});
