// Melanie's event contract (Contrato de arrendamiento de espacios para eventos sociales, 21 pages) appended to the proposal PDF,
// with its cover sheet (carátula, page 13) filled from the quote and the client's name on the signature page (page 14).
// Coordinates were measured from the contract PDF (letter, 612 × 792 pt): the value column runs from x 245 to 547 and each
// row's label sits at the "top" below (distance from the top of the page). If Melanie sends a new layout, re-measure.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const H = 792;
const ROWS = { nombre: 143, rfc: 169, domicilio: 195, evento: 221, fecha: 247, espacios: 273, aforo: 299, horario: 325, montaje: 351,
  desmontaje: 377, antesIva: 403, iva: 429, total: 455, calendario: 507, servicios: 533, planeador: 559, planta: 585, vigilancia: 611, permiso: 637 };
const MONEY = new Set(['antesIva', 'iva', 'total']);   // these rows already print "$" in the value column
const INK = rgb(0.10, 0.12, 0.32);

// Standard Helvetica only encodes WinAnsi (Latin-1 plus a few typographic marks): drop anything else.
const clean = t => String(t ?? '').replace(/[‐-‒]/g, '-').replace(/[^\x20-\x7E -ÿ–—‘’“”•…€]/g, '').replace(/\s+/g, ' ').trim();

// One line at up to 9.5 pt, shrinking to 7 pt; past that, two lines at 7 pt (the second one trimmed if it still overflows).
function fit(font, text, maxW) {
  for (let s = 9.5; s >= 7; s -= 0.5) if (font.widthOfTextAtSize(text, s) <= maxW) return { lines: [text], size: s };
  const size = 7, words = text.split(' '), lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1], t = cur ? cur + ' ' + w : w;
    if (font.widthOfTextAtSize(t, size) <= maxW || !cur) lines[lines.length - 1] = t;
    else if (lines.length < 2) lines.push(w);
    else lines[1] += ' ' + w;
  }
  while (lines[1] && font.widthOfTextAtSize(lines[1], size) > maxW) lines[1] = lines[1].replace(/\s*\S+(…)?$/, '…');
  return { lines, size };
}

// The contract alone, with its cover page (carátula) and the client's signature name filled in (19 dic 2026: sent once
// the client confirms, from the event page, instead of with the proposal).
export async function contractOnly(contractBytes, c) {
  c = c || {};
  const out = await PDFDocument.load(contractBytes), font = await out.embedFont(StandardFonts.Helvetica), pages = out.getPages();
  const car = pages[12], firmas = pages[13];
  if (car) for (const [k, top] of Object.entries(ROWS)) {
    const v = clean(c[k]); if (!v) continue;
    const x = MONEY.has(k) ? 262 : 251, { lines, size } = fit(font, v, 547 - 6 - x);
    if (lines.length === 1) car.drawText(lines[0], { x, y: H - top - 8, size, font, color: INK });
    else lines.forEach((l, i) => car.drawText(l, { x, y: H - top - 0.5 - i * 9, size, font, color: INK }));
  }
  const nombre = clean(c.nombre);
  if (firmas && nombre) { const s = 10, w = font.widthOfTextAtSize(nombre, s); firmas.drawText(nombre, { x: 433 - w / 2, y: H - 250, size: s, font, color: INK }); }
  out.setTitle(`Dos Búhos · Contrato${nombre ? ' · ' + nombre : ''}`);
  return out.save();
}
export async function withContract(proposalPdf, contractBytes, c) {
  c = c || {};
  const out = await PDFDocument.load(proposalPdf);
  const src = await PDFDocument.load(contractBytes);
  const pages = await out.copyPages(src, src.getPageIndices());
  const font = await out.embedFont(StandardFonts.Helvetica);
  const car = pages[12], firmas = pages[13];
  if (car) for (const [k, top] of Object.entries(ROWS)) {
    const v = clean(c[k]); if (!v) continue;
    const x = MONEY.has(k) ? 262 : 251, { lines, size } = fit(font, v, 547 - 6 - x);
    if (lines.length === 1) car.drawText(lines[0], { x, y: H - top - 8, size, font, color: INK });
    else lines.forEach((l, i) => car.drawText(l, { x, y: H - top - 0.5 - i * 9, size, font, color: INK }));
  }
  const nombre = clean(c.nombre);
  if (firmas && nombre) { const s = 10, w = font.widthOfTextAtSize(nombre, s); firmas.drawText(nombre, { x: 433 - w / 2, y: H - 250, size: s, font, color: INK }); }
  pages.forEach(p => out.addPage(p));
  out.setTitle(`Dos Búhos · Propuesta y contrato${nombre ? ' · ' + nombre : ''}`);
  return out.save();
}
