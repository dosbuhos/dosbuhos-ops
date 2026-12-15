// Which kit files do the hybrid frames need? Follows relative imports from every module whose page is a Hibrido-* frame.
import fs from 'node:fs'; import path from 'node:path';
const txt = (f) => fs.readFileSync(f, 'utf8');
const deps = (f) => [...txt(f).matchAll(/(?:from\s*|import\s*\(\s*|import\s+)['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => path.normalize(path.join(path.dirname(f), m[1])));
const lee = (f) => [...txt(f).matchAll(/readFileSync\(\s*['"`]([^'"`]+)['"`]/g)].map((m) => m[1]);
const all = fs.readdirSync('src').filter((f) => f.endsWith('.mjs')).map((f) => 'src/' + f);
const roots = [];
for (const f of all) { try { const m = await import('./' + f); const a = m.meta?.archivo; if (a && /^Hibrido-/.test(a)) roots.push([f, a]); } catch (e) { /* not a page module */ } }
const seen = new Set(), files = new Set();
const walk = (f) => { if (seen.has(f)) return; seen.add(f); if (!fs.existsSync(f)) { console.log('MISSING', f); return; } for (const d of deps(f)) walk(d); for (const r of lee(f)) files.add(`${f} reads ${r}`); };
roots.forEach(([f]) => walk(f));
console.log('page modules:', roots.length); console.log(roots.map(([f, a]) => `${a}<=${path.basename(f)}`).join('  '));
const need = [...seen].sort(); console.log('files needed:', need.length, 'bytes', need.reduce((s, f) => s + fs.statSync(f).size, 0));
console.log(need.join(' ')); console.log('file reads:', [...files].join(' | ') || 'none');
const notNeeded = [...fs.readdirSync('src').map((f) => 'src/' + f), ...fs.readdirSync('u').map((f) => 'u/' + f)].filter((f) => !seen.has(f));
console.log('not needed:', notNeeded.length, notNeeded.join(' '));
fs.writeFileSync('cierre.json', JSON.stringify({ roots, need }));
