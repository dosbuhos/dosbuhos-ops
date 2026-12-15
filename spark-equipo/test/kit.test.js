import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The app's kit (public/n/kit, written by diseno/kit/convierte.py) must give, for every frame, the very page saved as its
// reference (diseno/ref, written from the canvas kit by diseno/kit/exporta.py). Same HTML under the same stylesheet and
// fonts is the same picture; diseno/comparar then checks that in a real browser.
const PAG = /<title>(.*?)<\/title>[\s\S]*?<\/helmet>\n<div style="([^"]*)">\n([\s\S]*)\n<\/div>\n<\/x-dc>/;
test('every screen the app paints is its approved reference', async () => {
  const { PHONES, DESKS } = await import('../public/n/kit/marcos.js'), { BASE } = await import('../public/n/kit/fl.js');
  const marcos = JSON.parse(readFileSync(new URL('../diseno/ref/marcos.json', import.meta.url), 'utf8'));
  assert.equal(marcos.length, Object.keys(PHONES).length + Object.keys(DESKS).length, 'one reference per screen');
  assert.deepEqual(JSON.parse(readFileSync(new URL('../public/n/marcos.json', import.meta.url), 'utf8')), marcos, 'the app has the same list');
  for (const m of marcos) {
    const ref = readFileSync(new URL(`../diseno/ref/${m.marco}.html`, import.meta.url), 'utf8');
    let raiz, cuerpo;
    if (m.tipo === 'tel') { [, cuerpo] = PHONES[m.marco](); raiz = `${BASE} width: 390px; min-height: ${m.alto}px; display: flex; flex-direction: column; position: relative;`; }
    else [, , raiz, cuerpo] = DESKS[m.marco]().match(PAG);
    assert.ok(ref.includes(`<body><div style="${raiz}">\n${cuerpo}\n</div></body>`), `${m.marco} is not its reference`);
  }
});

test('the app ships the stylesheet and the fonts the references were drawn with', () => {
  const css = readFileSync(new URL('../public/n/spark.css', import.meta.url), 'utf8'), ref = readFileSync(new URL('../diseno/ref/e_p_inicio.html', import.meta.url), 'utf8');
  const reglas = css.slice(css.indexOf('@font-face'));
  assert.ok(ref.includes(`<style>\n${reglas}</style>`), 'same rules, same order');
  for (const f of css.match(/fonts\/[\w-]+\.woff2/g)) assert.deepEqual(readFileSync(new URL(`../public/n/${f}`, import.meta.url)), readFileSync(new URL(`../diseno/ref/${f}`, import.meta.url)), f);
});
