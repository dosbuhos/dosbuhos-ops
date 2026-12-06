// Names and notes the way a person would write them (Eric, 6 Dec 2026: "maggie bolin" and "JOHN SMITH" drive him crazy).
// Guests type into OpenTable, the website or an email however they like; Pulso stores and shows the tidy version.
// Nothing is invented: no accents added, no words changed, a word someone already wrote in mixed case is kept.

// Joining words that stay lowercase inside a name: "María de la Luz", "Ludwig van Beethoven".
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'das', 'do', 'dos', 'di', 'van', 'von', 'der', 'den', 'du', 'le', 'al', 'bin']);
const ROMANOS = /^(i{1,3}|iv|v|vi{1,3}|ix|x)$/i;
const SUFIJOS = { jr: 'Jr', 'jr.': 'Jr.', sr: 'Sr', 'sr.': 'Sr.' };
const letras = (t) => t.replace(/[^\p{L}]/gu, '');

/** One word in title case: after a hyphen or an apostrophe too (García-López, O'Brien), Mc as in McDonald. */
function palabra(t) {
  const b = t.toLowerCase();
  if (SUFIJOS[b]) return SUFIJOS[b];
  let out = b.replace(/(^|[-'’])(\p{L})/gu, (m, a, c) => a + c.toUpperCase());
  if (/^mc\p{L}{2,}/u.test(b)) out = `Mc${out.charAt(2).toUpperCase()}${out.slice(3)}`;
  return out;
}

/** "maggie bolin" → "Maggie Bolin"; "JUAN DE LA O" → "Juan de la O"; "BNI San Miguel" stays as written. */
export function nombrePropio(s) {
  const t = String(s ?? '').normalize('NFC').replace(/[​-‍﻿]/g, '').replace(/\s+/g, ' ')
    .replace(/\s+([,.;:])/g, '$1').replace(/,(?=\p{L})/gu, ', ')
    .replace(/^[\s,;:!¡?¿"“”*_-]+|[\s,;:!¡?¿"“”*_-]+$/gu, '').trim();
  if (!t || /@|\d{3}/.test(t)) return t;                                    // an email or a phone typed as a name: as is
  const solo = letras(t), todo = solo && (solo === solo.toLowerCase() || solo === solo.toUpperCase());
  return t.split(' ').map((w, i, ws) => {
    const l = letras(w);
    if (!l) return w;
    const minus = l === l.toLowerCase(), mayus = l === l.toUpperCase();
    if (i > 0 && i < ws.length - 1 && PARTICULAS.has(w.toLowerCase())) return w.toLowerCase();
    if (i > 0 && ROMANOS.test(w) && (todo || mayus)) return w.toUpperCase();
    // A whole name in one case is retyped; in a mixed one only the all-lowercase words and the shouted ones (four letters
    // or more with a vowel: "PEREZ", not "BNI" or "CDMX").
    if (todo || minus || (mayus && l.length >= 4 && /[aeiouáéíóúü]/iu.test(l))) return palabra(w);
    return w;
  }).join(' ');
}

/** A guest's note or request, tidied: spaces, repeated marks, a capital to start each sentence. A note typed all in
 *  capitals is set in sentence case. No full stop is added. */
export function notaLimpia(s) {
  let t = String(s ?? '').normalize('NFC').replace(/[​-‍﻿]/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return t;
  const solo = letras(t);
  if (solo.length >= 8 && solo === solo.toUpperCase() && solo !== solo.toLowerCase()) t = t.toLowerCase();
  t = t.replace(/(\p{L})\s+\.(?=\p{L})/gu, '$1. ')                                // "anniversary .table" → "anniversary. table"
    .replace(/\s+([,.;:!?)])/g, '$1').replace(/([(¿¡])\s+/g, '$1')
    .replace(/([!?])\1+/g, '$1').replace(/,{2,}/g, ',').replace(/(^|[^.])\.\.(?!\.)/g, '$1.')
    .replace(/([,;])(?=\p{L})/gu, '$1 ')
    .replace(/(\p{L}{2}[.!?])(?=\p{Lu})/gu, '$1 ');                                // "aniversario.Mesa" → "aniversario. Mesa"
  return t.replace(/^([¿¡"“(]*)(\p{Ll})/u, (m, a, c) => a + c.toUpperCase())
    .replace(/((?:\p{L}{2}|\d)[.!?]\s+|[!?]\s+)([¿¡"“(]*)(\p{Ll})/gu, (m, a, b, c) => a + b + c.toUpperCase());
}
