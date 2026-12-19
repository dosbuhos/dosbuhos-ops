// Display helpers for text that arrives from the CFDI as the vendor typed it.
// Pure functions, no DOM, so the tests can import them directly.

// Short words that are real acronyms and should stay in capitals.
const SIGLAS = new Set(['USA', 'LED', 'PVC', 'IVA', 'CDMX', 'BBQ', 'CMB', 'DIAM', 'SAT', 'UV', 'PET', 'XL', 'XXL', 'XG', 'XXG', 'GD', 'MD', 'CH']);

// Vendors type item names in capitals more often than not, and a phone then shows
// "BOTELLA VACIA BORDALESA BLANCA 750" across two lines. Shown as sentence case it
// reads like a word instead of a shout. The stored name is never touched: this is
// display only, so search, matching and the datalist keep the original.
export function legible(nombre) {
  const s = String(nombre ?? '').replace(/\s+/g, ' ').trim();
  const letras = s.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
  if (letras.length < 4) return s;
  const mayus = letras.replace(/[^A-ZÁÉÍÓÚÜÑ]/g, '').length;
  // Mixed-case names were typed with care; leave them alone.
  if (mayus / letras.length < 0.6) return s;

  const out = s.split(' ').map((w) => {
    if (/\d/.test(w)) return w;                       // 750ML, 7M3, T-MD, SO2: codes and sizes
    const limpio = w.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
    if (SIGLAS.has(limpio.toUpperCase())) return w;   // (DIAM USA) stays (DIAM USA)
    return w.toLocaleLowerCase('es-MX');
  }).join(' ');
  return out.charAt(0).toLocaleUpperCase('es-MX') + out.slice(1);
}
