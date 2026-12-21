// Every module the published app imports is published next to it (20 Dec 2026: flyer.js imported two new files that
// diseno/publica.mjs did not copy, and the flyer studio stopped opening).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

// muestra.js: the design frames' sample data, loaded only on a #/marco/ address in local previews, never published
const A_PROPOSITO = new Set(['app.js → ./muestra.js']);
test('public/n has every file its modules import', () => {
  const dir = new URL('../public/n/', import.meta.url), faltan = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const m of src.matchAll(/(?:^|\n)\s*import\s[^'"]*['"](\.\/[^'"]+)['"]|import\(\s*['"](\.\/[^'"]+)['"]\s*\)/g)) {
      const p = m[1] || m[2]; if (!existsSync(new URL(p, dir)) && !A_PROPOSITO.has(`${f} → ${p}`)) faltan.push(`${f} → ${p}`);
    }
  }
  assert.deepEqual(faltan, []);
});
