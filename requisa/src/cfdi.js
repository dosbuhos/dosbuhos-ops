// Reading a CFDI 4.0 (and 3.3) XML. No DOMParser in Workers, so this is a small stack parser:
// CFDI keeps everything in attributes, so we only need elements, their attributes and their nesting.
//
// What we take out of one factura:
//   header  — uuid, who issued it, when, totals, forma/método de pago, uso del CFDI
//   items   — one row per Concepto, with the SAT product code, quantity, unit and unit price
//   pagos   — for a type P complemento, which invoices it settles (closes out a PPD)

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unesc = (s) =>
  String(s).replace(/&(#x?[0-9a-fA-F]+|\w+);/g, (m, g) => {
    if (g[0] === '#') return String.fromCodePoint(parseInt(g[1] === 'x' || g[1] === 'X' ? g.slice(2) : g.slice(1), g[1] === 'x' || g[1] === 'X' ? 16 : 10));
    return ENT[g] !== undefined ? ENT[g] : m;
  });

const local = (name) => { const i = name.indexOf(':'); return i < 0 ? name : name.slice(i + 1); };

// Attributes are matched case-sensitively as the schema spells them, then exposed under their exact name.
function attrs(raw) {
  const o = {};
  const re = /([\w:.\-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(raw))) o[local(m[1])] = unesc(m[3] !== undefined ? m[3] : m[4]);
  return o;
}

// Parse into a tree of { name, attrs, children }. Comments, the XML declaration and text nodes are skipped:
// a CFDI carries no meaningful text content.
export function parseXML(xml) {
  const root = { name: '#root', attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<\/\s*([\w:.\-]+)\s*>|<\s*([\w:.\-]+)((?:\s+[\w:.\-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)\s*>/g;
  let m;
  while ((m = re.exec(xml))) {
    if (m[1]) { if (stack.length > 1) stack.pop(); continue; }        // closing tag
    if (!m[2]) continue;                                              // comment / declaration / CDATA
    const node = { name: local(m[2]), attrs: attrs(m[3] || ''), children: [] };
    stack[stack.length - 1].children.push(node);
    if (!m[4]) stack.push(node);                                      // not self-closing
  }
  return root;
}

const find = (node, name) => node.children.find((c) => c.name === name) || null;
const findAll = (node, name) => node.children.filter((c) => c.name === name);
// Depth-first search for the first element with this local name, anywhere below.
function deep(node, name) {
  for (const c of node.children) {
    if (c.name === name) return c;
    const hit = deep(c, name);
    if (hit) return hit;
  }
  return null;
}
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };

// --- unit normalisation -------------------------------------------------------------------------
// The XML says "1 Pieza @ $1,100". Only the free-text Descripcion knows it is a 20 kg sack, so the
// comparable price (pesos per kg) has to be read off the words. Anything we cannot read stays factor 1
// and can be corrected by hand in the catalog; factor_fuente records which it was.
const UNIDAD_SAT = {
  KGM: ['kg', 1], GRM: ['kg', 0.001], LTR: ['l', 1], MLT: ['l', 0.001], MTR: ['m', 1], CMT: ['m', 0.01],
  H87: ['pza', 1], EA: ['pza', 1], PCE: ['pza', 1], XBX: ['pza', 1], XPK: ['pza', 1], DZN: ['pza', 12],
  XUN: ['pza', 1], E48: ['serv', 1], ACT: ['serv', 1], HUR: ['hr', 1], MON: ['mes', 1],
};

const NUM = String.raw`(\d+(?:[.,]\d+)?)`;
const PATRONES = [
  [new RegExp(`${NUM}\\s*(kgs?|kilos?|kilogramos?)\\b`, 'i'), 'kg', 1],
  [new RegExp(`${NUM}\\s*(grs?|gramos?|g)\\b`, 'i'), 'kg', 0.001],
  [new RegExp(`${NUM}\\s*(lts?|litros?|l)\\b`, 'i'), 'l', 1],
  [new RegExp(`${NUM}\\s*(mls?|mililitros?)\\b`, 'i'), 'l', 0.001],
  [new RegExp(`${NUM}\\s*(mts?|metros?|m)\\b`, 'i'), 'm', 1],
  [new RegExp(`(?:c\\/|con\\s+|de\\s+|x\\s*)${NUM}\\s*(pz|pzas?|piezas?|rollos?|unidades?|u)\\b`, 'i'), 'pza', 1],
  [new RegExp(`${NUM}\\s*(pz|pzas?|piezas?|rollos?)\\b`, 'i'), 'pza', 1],
];

// "Gatos - Whiskas Alimento - Bulto de 20 Kg" -> { unidad_base: 'kg', factor: 20, fuente: 'auto' }
export function normalizaUnidad(descripcion, claveUnidad) {
  const d = String(descripcion || '');
  for (const [re, base, mult] of PATRONES) {
    const m = d.match(re);
    if (m) {
      const n = Number(String(m[1]).replace(',', '.'));
      if (Number.isFinite(n) && n > 0) return { unidad_base: base, factor: n * mult, fuente: 'auto' };
    }
  }
  const sat = UNIDAD_SAT[String(claveUnidad || '').toUpperCase()];
  if (sat) return { unidad_base: sat[0], factor: sat[1], fuente: 'auto' };
  return { unidad_base: 'pza', factor: 1, fuente: 'auto' };
}

// The fingerprint two vendors' wordings collapse onto. Lowercase, strip accents, drop sizes, filler
// words and punctuation, then sort what is left: vendors write the same thing in different orders
// ("Gatos - Whiskas Alimento - Bulto de 20 Kg" vs "WHISKAS ALIMENTO GATOS 20KG"), and both must land
// on one catalog row or the price history splits in two.
export function huella(descripcion) {
  const palabras = String(descripcion || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b\d+(?:[.,]\d+)?\s*(kgs?|kilos?|grs?|gramos?|lts?|litros?|mls?|pz|pzas?|piezas?|rollos?|unidades?|mts?|metros?|g|l|m|u)\b/g, ' ')
    .replace(/\b(bulto|caja|paquete|bolsa|saco|pack|de|del|la|el|los|las|con|para|y|a)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  return [...new Set(palabras)].sort().join(' ');
}

// --- the main read ------------------------------------------------------------------------------
export function parseCFDI(xml, archivo) {
  const doc = parseXML(xml);
  const c = find(doc, 'Comprobante');
  if (!c) return { error: 'no es un CFDI (falta el nodo Comprobante)' };

  const a = c.attrs;
  const emisor = find(c, 'Emisor')?.attrs || {};
  const receptor = find(c, 'Receptor')?.attrs || {};
  const tfd = deep(c, 'TimbreFiscalDigital')?.attrs || {};
  const uuid = String(tfd.UUID || '').toUpperCase();
  if (!uuid) return { error: 'CFDI sin timbre (no trae UUID)' };

  const impuestos = find(c, 'Impuestos')?.attrs || {};
  const tipo = a.TipoDeComprobante || 'I';

  const header = {
    uuid,
    serie: a.Serie || null,
    folio: a.Folio || null,
    tipo,
    version: a.Version || a.version || null,
    emisor_rfc: String(emisor.Rfc || '').toUpperCase(),
    emisor_nombre: emisor.Nombre || null,
    receptor_rfc: String(receptor.Rfc || '').toUpperCase(),
    fecha: a.Fecha || null,
    fecha_timbrado: tfd.FechaTimbrado || null,
    subtotal: num(a.SubTotal),
    descuento: num(a.Descuento),
    iva_trasladado: num(impuestos.TotalImpuestosTrasladados),
    total: num(a.Total),
    moneda: a.Moneda || 'MXN',
    tipo_cambio: num(a.TipoCambio, 1) || 1,
    forma_pago: a.FormaPago || null,
    metodo_pago: a.MetodoPago || null,
    uso_cfdi: receptor.UsoCFDI || null,
    archivo: archivo || null,
  };

  // Conceptos. The IVA rate sits one level down, on the Traslado, which is what lets us check that
  // the vendor stamped the right rate for what they sold.
  const conceptos = find(c, 'Conceptos');
  const items = (conceptos ? findAll(conceptos, 'Concepto') : []).map((n, i) => {
    const x = n.attrs;
    const tras = deep(n, 'Traslado')?.attrs || {};
    const esIVA = !tras.Impuesto || tras.Impuesto === '002';
    const cantidad = num(x.Cantidad);
    const valor = num(x.ValorUnitario);
    const u = normalizaUnidad(x.Descripcion, x.ClaveUnidad);
    return {
      linea: i + 1,
      clave_prodserv: x.ClaveProdServ || null,
      no_identificacion: x.NoIdentificacion || null,
      descripcion: x.Descripcion || '',
      cantidad,
      clave_unidad: x.ClaveUnidad || null,
      unidad: x.Unidad || null,
      valor_unitario: valor,
      descuento: num(x.Descuento),
      importe: num(x.Importe),
      objeto_imp: x.ObjetoImp || null,
      iva_tasa: esIVA && tras.TasaOCuota !== undefined ? num(tras.TasaOCuota, null) : (x.ObjetoImp === '01' ? 0 : null),
      unidad_base: u.unidad_base,
      factor: u.factor,
      factor_fuente: u.fuente,
      precio_base: u.factor > 0 ? valor / u.factor : valor,
      huella: huella(x.Descripcion),
    };
  });

  // A type P complemento carries no sellable lines; it says which PPD invoices got paid and when.
  const pagos = [];
  if (tipo === 'P') {
    const raiz = deep(c, 'Pagos');
    for (const p of raiz ? findAll(raiz, 'Pago') : []) {
      for (const d of findAll(p, 'DoctoRelacionado')) {
        pagos.push({
          doc_uuid: String(d.attrs.IdDocumento || '').toUpperCase(),
          fecha_pago: p.attrs.FechaPago || null,
          imp_pagado: num(d.attrs.ImpPagado),
          forma_pago: p.attrs.FormaDePagoP || p.attrs.FormaPago || null,
        });
      }
    }
  }

  return { header, items, pagos };
}

// --- what the SAT product code implies --------------------------------------------------------
// Only the families we actually buy, and only where the rate is not a judgement call. Used to ask a
// question ("esta factura trae IVA 0%, debería ser 16%"), never to change a number.
// 10121800 is processed pet food: the 2014 reform took it off the 0% rate and the Corte upheld that.
const IVA_POR_CLAVE = [
  [/^1012(18|19)/, 0.16, 'alimento procesado para mascotas'],
  [/^5[01]/, 0, 'alimentos y bebidas para consumo humano'],
  [/^101[01]/, 0, 'animales vivos y productos agrícolas'],
  [/^(14111|44)/, 0.16, 'papelería y consumibles de oficina'],
  [/^(47|53102)/, 0.16, 'limpieza'],
  [/^(31|39|40|46|52|56|72|73)/, 0.16, 'materiales, herramienta y servicios'],
  [/^(80|81|82|84|85|86|90|91|93|94)/, 0.16, 'servicios'],
];

export function ivaEsperado(claveProdServ) {
  const k = String(claveProdServ || '');
  for (const [re, tasa, porque] of IVA_POR_CLAVE) if (re.test(k)) return { tasa, porque };
  return null;
}
