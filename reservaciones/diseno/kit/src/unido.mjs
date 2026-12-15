// One stylesheet for the whole app. The hybrid frames are made of two kits: the first proposal's (classes) and the final
// version's, whose styles were written onto each element so the two never met (enLinea, juice). An app cannot ship
// inline styles (no hover, no focus, no media queries), so here the same fragments keep classes instead:
//   - every distinct set of final-kit styles gets a short id (fa, fb, ...); its classes become <id>-<class>, and every
//     element of a fragment also carries the bare id, so a selector with no class (h2, [hidden]) only reaches the fragment
//   - the first kit goes into a cascade layer and the final-kit sets stay outside it, so a final-kit rule always wins
//     over the first kit, as an inline style did, and !important is dropped from them, as juice dropped it
//   - what juice could not write inline is left out too (pseudo-elements, media queries), so the picture is the same
// UNIDO=1 switches enLinea to this; the frames built that way must compare equal to the references.
import { load } from 'cheerio';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

export const FUERA = [/^body\b/, /^\*/, /^h1\b/, /^button\b/, /^a\b/, /^table\b/, /^svg\b/, /^\.t tbody tr:last-child/, /^\.t \.u\b/];
const SETS = new Map();
// ids must not be a class of either kit (the final kit has a class `fi`): q1, q2, ... and build-u.mjs checks it
const letra = (n) => `q${n + 1}`;
export const conjuntos = () => [...SETS.values()];
/** A short fingerprint of a style set: how the browser, which has no registry, finds the id the build gave it. */
export const huella = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };

export function enLineaU(html, css) {
  let s = SETS.get(css); if (!s) { s = { id: letra(SETS.size), css, usos: 0 }; SETS.set(css, s); } s.usos++;
  const $ = load(`<div>${html}</div>`, null, false);
  const ids = new Set([...SETS.values()].map((x) => x.id));
  $('*').each((i, e) => { if (!i) return;                       // the wrapper stays bare, as in the inlined version
    const cls = ($(e).attr('class') || '').split(/\s+/).filter(Boolean);
    // a fragment inside a fragment was inlined first and had no classes left for the outer one to match: it keeps its own
    // names and only takes the outer id, which is what lets the outer set's bare selectors (td, span) reach it, as they did
    if (cls.some((c) => ids.has(c) && c !== s.id)) { $(e).attr('class', [s.id, ...cls].join(' ')); return; }
    if (cls.some((c) => ids.has(c))) throw new Error(`a class is named like a set id: ${cls.join(' ')}`);
    $(e).attr('class', [s.id, ...(e.tagName === 'table' && cls.includes('t') ? ['t'] : []), ...cls.map((c) => `${s.id}-${c}`)].join(' ')); });
  return $.html().replace(/&quot;/g, "'");
}

/** A final-kit set as class rules: the rules juice applied, renamed and fenced to its fragments. `fuera` lists what was left out. */
export function cssDeConjunto({ id, css }, fuera = []) {
  const limpio = css.split('}').map((r) => r.trim()).filter((r) => r && !FUERA.some((x) => x.test(r))).map((r) => `${r}}`).join('\n');
  const raiz = postcss.parse(limpio);
  raiz.walkAtRules((a) => { fuera.push(`${id} @${a.name} ${a.params}`.slice(0, 90)); a.remove(); });
  raiz.walkRules((r) => {
    const sels = r.selectors.filter((s) => { const pe = /::|:(before|after|first-line|first-letter)\b/.test(s); if (pe) fuera.push(`${id} ${s}`.slice(0, 90)); return !pe; });
    if (!sels.length) { r.remove(); return; }
    r.selectors = sels.map((s) => selectorParser((raizS) => raizS.each((sel) => {
      let grupo = [], out = [];
      const cerrar = () => { if (grupo.length && !grupo.some((n) => n.type === 'class')) { const donde = grupo.findLast((n) => n.type !== 'pseudo') || grupo[0];
          sel.insertAfter(donde, selectorParser.pseudo({ value: ':where', nodes: [selectorParser.selector({ nodes: [selectorParser.className({ value: id })] })] })); } grupo = []; };
      for (const n of [...sel.nodes]) { if (n.type === 'combinator') cerrar(); else grupo.push(n); }
      cerrar();
      sel.walkClasses((n) => { if (n.value !== id) n.value = `${id}-${n.value}`; });
    })).processSync(s));
    r.walkDecls((d) => { d.important = false; });
  });
  return raiz.toString();
}

/** The first kit of every page as one list of rules, in order of first appearance. A selector that two sections style
 *  differently (the Ventas header is a little smaller) keeps both versions, each fenced to its sections with :where(), which
 *  adds no weight: `body.s-ventas` in the app says which section is on screen. */
export function hojaPrimerKit(paginas, cercaDe = () => '') {
  const porSel = new Map(), nodos = [];
  for (const { archivo, seccion, css } of paginas) for (const n of postcss.parse(css).nodes) { if (n.type === 'comment') continue;
    if (n.type === 'rule') { const k = n.selector.replace(/\s+/g, ' '), cuerpo = n.nodes.map((d) => d.toString()).join('; ').replace(/\s+/g, ' '); if (!porSel.has(k)) porSel.set(k, new Map()); const m = porSel.get(k); if (!m.has(cuerpo)) m.set(cuerpo, { paginas: new Set(), secciones: new Set() }); m.get(cuerpo).paginas.add(archivo); m.get(cuerpo).secciones.add(seccion); nodos.push({ n, k, cuerpo }); }
    else nodos.push({ n }); }
  const choques = [...porSel].filter(([, m]) => m.size > 1), cerca = new Map(), sinArreglo = [];
  for (const [sel, m] of choques) { const vs = [...m], todas = vs.flatMap(([, v]) => [...v.secciones]);
    if (new Set(todas).size !== todas.length) { sinArreglo.push(sel); continue; }               // one section on two versions: needs a hand
    for (const [cuerpo, v] of vs) { const otras = vs.filter(([c]) => c !== cuerpo).flatMap(([, o]) => [...o.secciones]);
      cerca.set(`${sel}\n${cuerpo}`, v.secciones.size === 1 ? `:where(body.s-${[...v.secciones][0]})` : `:where(body${otras.map((x) => `:not(.s-${x})`).join('')})`); } }
  // `cercaDe(rule text, pages that load it)` may fence a rule that would otherwise reach a page that never loaded it
  const idx = new Map(), lista = [], seqs = []; let i = 0;
  for (const { archivo } of paginas) { const seq = []; seqs.push(seq); for (const n of postcss.parse(paginas.find((p) => p.archivo === archivo).css).nodes) { if (n.type === 'comment') continue; const x = nodos[i++];
    let t = x.n.toString().replace(/\s+/g, ' ').trim(); const c = x.k && cerca.get(`${x.k}\n${x.cuerpo}`);
    if (c) { const r = x.n.clone(); r.selectors = r.selectors.map((y) => `${c} ${y}`); t = r.toString().replace(/\s+/g, ' ').trim(); }
    if (!idx.has(t)) { idx.set(t, lista.length); lista.push({ t, sel: x.n.type === 'rule' && !c ? x.n.selector : '', nodo: x.n, paginas: new Set() }); }
    lista[idx.get(t)].paginas.add(archivo); if (seq.at(-1) !== idx.get(t)) seq.push(idx.get(t)); } }
  // one order that keeps every page's own order (later wins at equal weight): a topological sort of "comes before"
  const sig = lista.map(() => new Set()), ent = lista.map(() => 0);
  for (const seq of seqs) for (let j = 1; j < seq.length; j++) if (seq[j - 1] !== seq[j] && !sig[seq[j - 1]].has(seq[j])) { sig[seq[j - 1]].add(seq[j]); ent[seq[j]]++; }
  const listos = lista.map((_, j) => j).filter((j) => !ent[j]), puesto = [], ciclo = [];
  while (listos.length) { listos.sort((a, b) => a - b); const j = listos.shift(); puesto.push(j); for (const h of sig[j]) if (!--ent[h]) listos.push(h); }
  if (puesto.length < lista.length) { for (let j = 0; j < lista.length; j++) if (!puesto.includes(j)) { ciclo.push(lista[j].t.slice(0, 80)); puesto.push(j); } }
  // pages that load the same parts in a different order make cycles; first appearance is kept and the frames are the judge
  const ordenada = lista;
  const orden = ordenada.map((r) => { const c = r.sel ? cercaDe(r.t, r.paginas) : ''; if (!c) return r.t; const k2 = r.nodo.clone(); k2.selectors = k2.selectors.map((y) => `${c} ${y}`); return k2.toString().replace(/\s+/g, ' ').trim(); });
  return { css: orden.join('\n'), reglas: orden.length, lista, ciclo, choques: choques.map(([sel, m]) => ({ sel, versiones: [...m].map(([cuerpo, v]) => ({ cuerpo: cuerpo.slice(0, 110), secciones: [...v.secciones], paginas: [...v.paginas] })) })), sinArreglo };
}
